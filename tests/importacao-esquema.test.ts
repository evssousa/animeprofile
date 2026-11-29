// Importação do site antigo, entrega 1: migrations 016–018 e o gerador de DDL das tabelas espelho.
// Só dados inventados (nada do dump real).
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { ddl, lerEsquema, tipoMysql } from "../scripts/import/esquema-para-mysql.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";

const ESQUEMA = [
  { tipo: "coluna", tabela: "public.coisas", coluna: "id", posicao: 1, udt_name: "uuid", nullable: false, default: "gen_random_uuid()" },
  { tipo: "coluna", tabela: "public.coisas", coluna: "user_id", posicao: 2, udt_name: "uuid", nullable: false, default: null },
  { tipo: "coluna", tabela: "public.coisas", coluna: "nome", posicao: 3, udt_name: "text", nullable: false, default: "'x'::text" },
  { tipo: "coluna", tabela: "public.coisas", coluna: "tags", posicao: 4, udt_name: "_text", nullable: true, default: null },
  { tipo: "coluna", tabela: "public.coisas", coluna: "criado", posicao: 5, udt_name: "timestamptz", nullable: false, default: "now()" },
  { tipo: "coluna", tabela: "public.coisas", coluna: "ativo", posicao: 6, udt_name: "bool", nullable: false, default: "true" },
  { tipo: "chave", tabela: "public.coisas", nome: "coisas_pkey", kind: "p", def: "PRIMARY KEY (id)" },
  { tipo: "chave", tabela: "public.coisas", nome: "coisas_u", kind: "u", def: "UNIQUE (user_id, nome)" },
  { tipo: "chave", tabela: "public.coisas", nome: "coisas_fk", kind: "f", def: "FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE" },
  { tipo: "coluna", tabela: "public.contador", coluna: "id", posicao: 1, udt_name: "int8", nullable: false, default: "nextval('contador_id_seq'::regclass)" },
  { tipo: "coluna", tabela: "public.contador", coluna: "valor", posicao: 2, udt_name: "numeric", nullable: true, default: null, precisao: 10, escala: 2 },
  { tipo: "chave", tabela: "public.contador", nome: "contador_pkey", kind: "p", def: "PRIMARY KEY (id)" },
];

describe("esquema-para-mysql", () => {
  it("converte tipos", () => {
    expect(tipoMysql({ udt_name: "uuid" }, false)).toBe("CHAR(36) CHARACTER SET ascii");
    expect(tipoMysql({ udt_name: "text" }, true)).toBe("VARCHAR(191)");
    expect(tipoMysql({ udt_name: "text" }, false)).toBe("TEXT");
    expect(tipoMysql({ udt_name: "_uuid" }, false)).toBe("JSON");
    expect(tipoMysql({ udt_name: "jsonb" }, false)).toBe("JSON");
    expect(tipoMysql({ udt_name: "app_role" }, false)).toBe("VARCHAR(40)");
  });

  it("gera chaves, FK de dono, padrões e AUTO_INCREMENT", () => {
    const sql = ddl(ESQUEMA, "public.coisas");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS `coisas`");
    expect(sql).toContain("`nome` VARCHAR(191) NOT NULL DEFAULT 'x'");
    expect(sql).toContain("`criado` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)");
    expect(sql).toContain("`ativo` TINYINT(1) NOT NULL DEFAULT 1");
    expect(sql).toContain("UNIQUE KEY `coisas_u1` (`user_id`, `nome`)");
    expect(sql).toContain("FOREIGN KEY (`user_id`) REFERENCES users(id) ON DELETE CASCADE");
    expect(sql).toContain("`imported_at` DATETIME(3) NULL");
    expect(sql).not.toContain("gen_random_uuid");
    const c = ddl(ESQUEMA, "public.contador");
    expect(c).toContain("`id` BIGINT NOT NULL AUTO_INCREMENT");
    expect(c).toContain("`valor` DECIMAL(10,2) NULL");
  });

  it("lê JSON Lines", () => {
    expect(lerEsquema('{"a":1}\n\n{"a":2}\n')).toEqual([{ a: 1 }, { a: 2 }]);
  });
});

describe("migrations 016–018", () => {
  let server: Awaited<ReturnType<typeof createDB>>;
  const U = "aaaaaaaa-0000-4000-8000-000000000001";

  beforeAll(async () => {
    server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
    const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
    await migrate(config, () => {});
    expect(await migrate(config, () => {})).toEqual([]); // segunda vez não aplica nada
    // as tabelas espelho geradas também precisam ser aceitas pelo banco
    await (async () => {
      setPool(createPool({ ...config, connectionLimit: 2 }));
      await exec(ddl(ESQUEMA, "public.coisas").replace("REFERENCES users(id)", "REFERENCES users(id)"));
      await exec(ddl(ESQUEMA, "public.contador"));
    })();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("conta, perfil e dependentes apagam juntos", async () => {
    await exec("INSERT INTO users (id, email, origin) VALUES (?, 'fulano@example.com', 'supabase')", [U]);
    await exec("INSERT INTO profiles (id, username) VALUES (?, 'fulano')", [U]);
    await exec("INSERT INTO user_roles (user_id, role) VALUES (?, 'author')", [U]);
    await exec("INSERT INTO coisas (id, user_id, nome) VALUES ('c1', ?, 'a')", [U]);
    await exec("DELETE FROM users WHERE id = ?", [U]);
    const [p] = await query<{ n: number }>("SELECT COUNT(*) n FROM profiles");
    const [r] = await query<{ n: number }>("SELECT COUNT(*) n FROM user_roles");
    const [c] = await query<{ n: number }>("SELECT COUNT(*) n FROM coisas");
    expect([Number(p.n), Number(r.n), Number(c.n)]).toEqual([0, 0, 0]);
  });

  it("papel fora da lista é recusado", async () => {
    await exec("INSERT INTO users (id, email) VALUES (?, 'b@example.com')", [U]);
    await expect(exec("INSERT INTO user_roles (user_id, role) VALUES (?, 'user')", [U])).rejects.toThrow();
  });

  it("legacy_rows guarda a linha inteira", async () => {
    await exec("INSERT INTO legacy_rows (tabela, row_id, user_id, dados) VALUES ('otaku_rooms', 'r1', ?, ?)", [U, JSON.stringify({ a: 1 })]);
    const [l] = await query<{ dados: string }>("SELECT dados FROM legacy_rows WHERE tabela='otaku_rooms'");
    expect(JSON.parse(l.dados)).toEqual({ a: 1 });
  });
});
