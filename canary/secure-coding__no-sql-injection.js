// ringosec canary: must trigger secure-coding/no-sql-injection. Never runs.
export const find = (db, id) => db.query(`SELECT * FROM users WHERE id = ${id}`);
