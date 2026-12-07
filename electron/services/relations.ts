/**
 * Relation helpers that tolerate dangling references.
 *
 * Databases created by the installed app (see dbInit.ts) have no foreign-key
 * constraints, so deleting a class can leave Student or ClassTeacher rows
 * whose classId no longer exists. Prisma's `include: { class: true }` throws
 * "Inconsistent query result: Field class is required to return data, got
 * null" on such rows, and that error takes down the entire list.
 *
 * These helpers load classes in a separate query and attach them, using
 * `null` for a missing class, so one bad row can never hide unrelated records.
 * Nothing in the database is modified.
 */

// Accepts the root client or a transaction client.
type Db = any;

export async function loadClassMap(
  db: Db,
  classIds: Array<string | null | undefined>,
  withParent = false
): Promise<Map<string, any>> {
  const ids = [...new Set(classIds.filter((id): id is string => !!id))];
  if (ids.length === 0) return new Map();
  // `parent` is an optional relation, so including it is safe even when a
  // department row is missing.
  const classes = await db.class.findMany({
    where: { id: { in: ids } },
    ...(withParent ? { include: { parent: true } } : {}),
  });
  return new Map(classes.map((c: any) => [c.id, c]));
}

/** Attach `class` (or null when the class row is missing) to each student. */
export async function attachClasses<T extends { classId: string }>(
  db: Db,
  students: T[],
  withParent = false
): Promise<Array<T & { class: any }>> {
  const map = await loadClassMap(db, students.map((s) => s.classId), withParent);
  return students.map((s) => ({ ...s, class: map.get(s.classId) ?? null }));
}

export async function attachClass<T extends { classId: string }>(
  db: Db,
  student: T | null,
  withParent = false
): Promise<(T & { class: any }) | null> {
  if (!student) return null;
  const [withClass] = await attachClasses(db, [student], withParent);
  return withClass;
}

/**
 * For teachers loaded with `include: { classAssignments: true }` (no nested
 * class), attach each assignment's class and drop assignments that point to
 * a class which no longer exists.
 */
export async function attachAssignmentClasses<
  T extends { classAssignments?: Array<{ classId: string }> }
>(db: Db, teachers: T[]): Promise<T[]> {
  const allIds = teachers.flatMap((t) => (t.classAssignments || []).map((a) => a.classId));
  const map = await loadClassMap(db, allIds);
  return teachers.map((t) => ({
    ...t,
    classAssignments: (t.classAssignments || [])
      .filter((a) => map.has(a.classId))
      .map((a) => ({ ...a, class: map.get(a.classId) })),
  }));
}

/**
 * Department category for a class: the parent department's type when the
 * class sits under a department, otherwise the class's own type.
 */
export function departmentType(cls: any): string | null {
  if (!cls) return null;
  return cls.parent?.type || cls.type || null;
}
