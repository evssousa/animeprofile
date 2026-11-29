// Propõe o DDL MySQL/MariaDB das tabelas espelho a partir do esquema.jsonl do pacote (docs/plano-contas-fase2.md, 1.4).
// Uso: node scripts/import/esquema-para-mysql.mjs <esquema.jsonl> <schema.tabela> [...]
// A saída é revisada à mão antes de virar migration (migration aplicada não se corrige).
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const DONO_RE = /REFERENCES (auth\.users|profiles|public\.profiles)\(id\)/;

export function lerEsquema(texto) {
  return texto.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
}

/** Nome da tabela no MySQL: sem o esquema ("public.user_stickers" → "user_stickers"). */
export function nomeMysql(tabela) {
  return tabela.split(".").pop();
}

/** Colunas listadas numa definição de chave: "PRIMARY KEY (a, b)" → ["a","b"]. */
function colunasDaChave(def) {
  const m = def.match(/\(([^)]*)\)/);
  return m ? m[1].split(",").map((s) => s.trim().replace(/"/g, "")) : [];
}

export function tipoMysql(col, indexada) {
  const u = col.udt_name;
  if (u.startsWith("_")) return "JSON"; // arrays
  switch (u) {
    case "uuid": return "CHAR(36) CHARACTER SET ascii";
    case "text": case "varchar": case "bpchar": case "citext":
      if (indexada) return `VARCHAR(${col.tamanho && col.tamanho <= 191 ? col.tamanho : 191})`;
      if (col.tamanho && col.tamanho <= 1000) return `VARCHAR(${col.tamanho})`;
      return "TEXT";
    case "timestamptz": case "timestamp": return "DATETIME(3)";
    case "date": return "DATE";
    case "time": case "timetz": return "TIME";
    case "bool": return "TINYINT(1)";
    case "int2": return "SMALLINT";
    case "int4": return "INT";
    case "int8": return "BIGINT";
    case "numeric": return col.precisao ? `DECIMAL(${col.precisao},${col.escala ?? 0})` : "DECIMAL(14,2)";
    case "float4": case "float8": return "DOUBLE";
    case "json": case "jsonb": return "JSON";
    case "inet": return "VARCHAR(45)";
    default: return "VARCHAR(40)"; // enum (USER-DEFINED) e o resto
  }
}

function padrao(col, tipo) {
  const d = col.default;
  if (d == null) return "";
  if (/^now\(\)|CURRENT_TIMESTAMP/i.test(d) && tipo.startsWith("DATETIME")) return " DEFAULT CURRENT_TIMESTAMP(3)";
  if (/^nextval\(/.test(d)) return ""; // tratado como AUTO_INCREMENT na PK
  if (tipo === "JSON" || tipo === "TEXT") return ""; // MariaDB aceita, mas o importador sempre manda o valor
  const lit = d.match(/^'(.*)'::/);
  if (lit) return ` DEFAULT '${lit[1].replace(/'/g, "''")}'`;
  if (/^-?\d+(\.\d+)?$/.test(d)) return ` DEFAULT ${d}`;
  if (d === "true" || d === "false") return ` DEFAULT ${d === "true" ? 1 : 0}`;
  return ""; // funções (gen_random_uuid() etc.) → sem padrão
}

export function ddl(esquema, tabela) {
  const cols = esquema.filter((x) => x.tipo === "coluna" && x.tabela === tabela).sort((a, b) => a.posicao - b.posicao);
  if (!cols.length) throw new Error(`tabela sem colunas no esquema: ${tabela}`);
  const chaves = esquema.filter((x) => x.tipo === "chave" && x.tabela === tabela);
  const pk = chaves.find((k) => k.kind === "p");
  const pkCols = pk ? colunasDaChave(pk.def) : [];
  const unicas = chaves.filter((k) => k.kind === "u").map((k) => colunasDaChave(k.def));
  const fksDono = chaves.filter((k) => k.kind === "f" && DONO_RE.test(k.def)).map((k) => colunasDaChave(k.def)[0]);
  const indexadas = new Set([...pkCols, ...unicas.flat(), ...cols.filter((c) => /_id$/.test(c.coluna)).map((c) => c.coluna)]);
  const nome = nomeMysql(tabela);

  const linhas = cols.map((c) => {
    const tipo = tipoMysql(c, indexadas.has(c.coluna));
    const auto = pkCols.length === 1 && pkCols[0] === c.coluna && /^nextval\(/.test(c.default ?? "") ? " AUTO_INCREMENT" : "";
    const nulo = c.nullable && !pkCols.includes(c.coluna) ? " NULL" : " NOT NULL";
    return `  \`${c.coluna}\` ${tipo}${nulo}${auto || padrao(c, tipo)}`;
  });
  linhas.push("  `imported_at` DATETIME(3) NULL");
  if (pkCols.length) linhas.push(`  PRIMARY KEY (${pkCols.map((c) => `\`${c}\``).join(", ")})`);
  unicas.forEach((u, i) => linhas.push(`  UNIQUE KEY \`${nome}_u${i + 1}\` (${u.map((c) => `\`${c}\``).join(", ")})`));
  const jaIndexadas = new Set([pkCols[0], ...unicas.map((u) => u[0])]);
  for (const c of cols) {
    if (/_id$/.test(c.coluna) && !jaIndexadas.has(c.coluna)) linhas.push(`  KEY \`${nome}_${c.coluna}\` (\`${c.coluna}\`)`);
  }
  for (const f of fksDono) {
    linhas.push(`  CONSTRAINT \`${nome}_${f}_fk\` FOREIGN KEY (\`${f}\`) REFERENCES users(id) ON DELETE CASCADE`);
  }
  return `CREATE TABLE IF NOT EXISTS \`${nome}\` (\n${linhas.join(",\n")}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [arquivo, ...tabelas] = process.argv.slice(2);
  if (!arquivo || !tabelas.length) {
    console.error("Uso: node scripts/import/esquema-para-mysql.mjs <esquema.jsonl> <schema.tabela> [...]");
    process.exit(1);
  }
  const esquema = lerEsquema(readFileSync(arquivo, "utf8"));
  console.log(tabelas.map((t) => `-- ${t}\n${ddl(esquema, t)}`).join("\n\n"));
}
