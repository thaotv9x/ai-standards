# Executable Standard Configs

Machine-enforceable linter, formatter, and static analysis configurations paired with written standards so CI pipelines enforce deterministic rules automatically.

| Directory | Config File(s) | Enforces |
|---|---|---|
| `java/` | [checkstyle.xml](java/checkstyle.xml) | `STD-CODE-001`, `STD-CODE-002`, `STD-JAVA-001` |
| `angular/` | [tsconfig.strict.json](angular/tsconfig.strict.json), [eslint.config.mjs](angular/eslint.config.mjs) | `STD-CODE-001`, `STD-ANG-001`, `STD-ANG-002` |
| `database/` | [.sqlfluff](database/.sqlfluff) | `STD-DB-001`, `STD-DB-002`, `STD-PG-001`, `STD-MSSQL-001`, `STD-ORA-001`, `STD-MYSQL-001` |
| `unity/` | *(Deferred — excluded from Phase 3)* | Reserved for future Unity onboarding |
