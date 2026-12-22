# Executable Standard Configs

Machine-enforceable linter, formatter, and static analysis configurations paired with written standards so CI pipelines enforce deterministic rules automatically.

| Directory | Config File(s) | Enforces |
|---|---|---|
| `java/` | [checkstyle.xml](java/checkstyle.xml) (`MethodLength <= 50`, `NestedIfDepth <= 3`, `CyclomaticComplexity <= 12`) | `STD-CODE-001`, `STD-CODE-002`, `STD-JAVA-001` |
| `angular/` | [tsconfig.strict.json](angular/tsconfig.strict.json), [eslint.config.mjs](angular/eslint.config.mjs) (Angular 21/22, controlled `DomSanitizer` allowlist check) | `STD-CODE-001`, `STD-ANG-001`, `STD-ANG-002`, `STD-ANG-003` |
| `database/` | Dialect-neutral [.sqlfluff](database/.sqlfluff) (`rules = core,AM04`) + per-engine dialect overrides: [postgres.sqlfluff](database/dialects/postgres.sqlfluff), [mysql.sqlfluff](database/dialects/mysql.sqlfluff), [tsql.sqlfluff](database/dialects/tsql.sqlfluff), [oracle.sqlfluff](database/dialects/oracle.sqlfluff) | `STD-DB-001`, `STD-DB-002`, `STD-PG-001..002`, `STD-MYSQL-001..002`, `STD-MSSQL-001..002`, `STD-ORA-001..002` |
| `unity/` | *(Deferred / Reserved — excluded from Phase 3)* | Reserved for future Unity onboarding |
