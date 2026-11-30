import type { Student, Orbit } from "@/types/database.types";

export interface OrbitLocationMatch {
  orbitId: string;
  orbitName: string;
  confidence: "high" | "medium";
  matchType: "panchayath" | "place" | "orbit_panchayaths";
  matchedLocation: string;
  assignedCount: number;
  reason: string;
}

/**
 * Normalizes a location name by trimming, lowercasing, and stripping
 * common administrative suffixes like panchayath, municipality, gp, etc.
 */
export function normalizeLocation(loc: string | null | undefined): string {
  if (!loc) return "";
  return loc
    .toLowerCase()
    .replace(/[,.-]/g, " ")
    .replace(/\b(grama\s*panchayath|grama\s*panchayat|panchayath|panchayat|municipality|muncipality|corporation|gp)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Builds the index of assigned scholar locations and orbit jurisdiction maps.
 */
export function buildLocationMatcher(allStudents: Student[], orbits: Orbit[]) {
  const orbitMap = new Map<string, Orbit>();
  orbits.forEach((o) => orbitMap.set(o.id, o));

  // 1. Index of assigned scholars
  // Map<normalizedName, Map<orbitId, count>>
  const panchayathToOrbits = new Map<string, Map<string, number>>();
  const placeToOrbits = new Map<string, Map<string, number>>();

  allStudents.forEach((s) => {
    const orbId = s.orbit_id;
    if (!orbId || orbId === "none") return;

    const rawPlace = s.place?.trim();
    const rawPan = s.panchayath?.trim();

    if (rawPan) {
      const normPan = normalizeLocation(rawPan);
      if (normPan.length >= 2) {
        if (!panchayathToOrbits.has(normPan)) panchayathToOrbits.set(normPan, new Map());
        const orbCounts = panchayathToOrbits.get(normPan)!;
        orbCounts.set(orbId, (orbCounts.get(orbId) || 0) + 1);
      }
    }

    if (rawPlace) {
      const normPlace = normalizeLocation(rawPlace);
      if (normPlace.length >= 2) {
        if (!placeToOrbits.has(normPlace)) placeToOrbits.set(normPlace, new Map());
        const orbCounts = placeToOrbits.get(normPlace)!;
        orbCounts.set(orbId, (orbCounts.get(orbId) || 0) + 1);
      }
    }
  });

  // 2. Index of Orbit official tagged panchayaths list
  const orbitJurisdictionList: { orbitId: string; normalizedPanchayaths: string[] }[] = [];
  orbits.forEach((orb) => {
    if (orb.panchayaths) {
      const parts = orb.panchayaths
        .split(/[,;\n]+/)
        .map((p) => normalizeLocation(p))
        .filter((p) => p.length >= 2);

      if (parts.length > 0) {
        orbitJurisdictionList.push({
          orbitId: orb.id,
          normalizedPanchayaths: parts,
        });
      }
    }
  });

  // Helper to pick the orbit with the highest count of assigned scholars
  const getTopOrbit = (countsMap: Map<string, number>) => {
    let topId: string | null = null;
    let topCount = 0;
    for (const [id, count] of countsMap.entries()) {
      if (count > topCount) {
        topId = id;
        topCount = count;
      }
    }
    return topId && topCount > 0 ? { orbitId: topId, count: topCount } : null;
  };

  /**
   * Matches an unassigned scholar's location against assigned scholars & orbit jurisdictions.
   */
  const matchStudent = (student: Student): OrbitLocationMatch | null => {
    const rawPlace = (student.place || "").trim();
    const rawPan = (student.panchayath || "").trim();
    const normPlace = normalizeLocation(rawPlace);
    const normPan = normalizeLocation(rawPan);

    // 1. Exact match on student's Panchayath from assigned scholars
    if (normPan && panchayathToOrbits.has(normPan)) {
      const top = getTopOrbit(panchayathToOrbits.get(normPan)!);
      if (top) {
        const orb = orbitMap.get(top.orbitId);
        const orbName = orb ? orb.name : top.orbitId;
        return {
          orbitId: top.orbitId,
          orbitName: orbName,
          confidence: "high",
          matchType: "panchayath",
          matchedLocation: rawPan,
          assignedCount: top.count,
          reason: `Panchayath '${rawPan}' (${top.count} assigned ${top.count === 1 ? "scholar" : "scholars"})`,
        };
      }
    }

    // 2. Student's Place matches an assigned scholar's Panchayath
    if (normPlace && panchayathToOrbits.has(normPlace)) {
      const top = getTopOrbit(panchayathToOrbits.get(normPlace)!);
      if (top) {
        const orb = orbitMap.get(top.orbitId);
        const orbName = orb ? orb.name : top.orbitId;
        return {
          orbitId: top.orbitId,
          orbitName: orbName,
          confidence: "high",
          matchType: "panchayath",
          matchedLocation: rawPlace,
          assignedCount: top.count,
          reason: `Location '${rawPlace}' matches panchayath of ${top.count} assigned scholars`,
        };
      }
    }

    // 3. Student's Place matches assigned scholars' Place
    if (normPlace && placeToOrbits.has(normPlace)) {
      const top = getTopOrbit(placeToOrbits.get(normPlace)!);
      if (top) {
        const orb = orbitMap.get(top.orbitId);
        const orbName = orb ? orb.name : top.orbitId;
        return {
          orbitId: top.orbitId,
          orbitName: orbName,
          confidence: "medium",
          matchType: "place",
          matchedLocation: rawPlace,
          assignedCount: top.count,
          reason: `Place '${rawPlace}' (${top.count} assigned ${top.count === 1 ? "scholar" : "scholars"})`,
        };
      }
    }

    // 4. Student's Panchayath matches Orbit's official jurisdiction list
    if (normPan) {
      for (const item of orbitJurisdictionList) {
        const hasMatch = item.normalizedPanchayaths.some(
          (p) => p === normPan || p.includes(normPan) || normPan.includes(p)
        );
        if (hasMatch) {
          const orb = orbitMap.get(item.orbitId);
          const orbName = orb ? orb.name : item.orbitId;
          return {
            orbitId: item.orbitId,
            orbitName: orbName,
            confidence: "high",
            matchType: "orbit_panchayaths",
            matchedLocation: rawPan,
            assignedCount: 0,
            reason: `Panchayath '${rawPan}' matches official orbit jurisdiction`,
          };
        }
      }
    }

    // 5. Student's Place matches Orbit's official jurisdiction list
    if (normPlace) {
      for (const item of orbitJurisdictionList) {
        const hasMatch = item.normalizedPanchayaths.some(
          (p) => p === normPlace || p.includes(normPlace) || normPlace.includes(p)
        );
        if (hasMatch) {
          const orb = orbitMap.get(item.orbitId);
          const orbName = orb ? orb.name : item.orbitId;
          return {
            orbitId: item.orbitId,
            orbitName: orbName,
            confidence: "medium",
            matchType: "orbit_panchayaths",
            matchedLocation: rawPlace,
            assignedCount: 0,
            reason: `Place '${rawPlace}' matches official orbit jurisdiction`,
          };
        }
      }
    }

    return null;
  };

  return {
    matchStudent,
  };
}
