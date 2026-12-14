// Janela de um emblema personalizado (dado pelo painel): nome, descrição e emoji ou imagem.
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { CAMPO, Campo, EnvioImagem } from "~/components/admin/campos";
import { Botao, Janela } from "~/components/admin/ui";
import { GlifoEmblema } from "~/components/visual/GlifoEmblema";
import { NOME_PROTEGIDO } from "~/lib/loja/admin-regras";
import type { PersonalizadoAdmin } from "~/server/admin/loja-admin.server";

export function EditorEmblemaPersonalizado({ emblema: m, onFechar }: { emblema: PersonalizadoAdmin | null; onFechar: () => void }) {
  const f = useFetcher<{ ok: boolean; erro?: string; erros?: Record<string, string> }>();
  const erros = f.data?.erros ?? {};
  const [emoji, setEmoji] = useState(m?.emoji ?? "");
  const [imagem, setImagem] = useState(m?.imagem ?? "");
  const [enviando, setEnviando] = useState(false);
  const fixo = m?.nome === NOME_PROTEGIDO;
  useEffect(() => {
    if (f.state === "idle" && f.data?.ok) onFechar();
  }, [f.state, f.data, onFechar]);
  return (
    <Janela
      aberta
      titulo={m ? `Editar “${m.nome}”` : "Novo emblema"}
      onFechar={onFechar}
      rodape={
        <>
          <Botao onClick={onFechar}>Cancelar</Botao>
          <Botao type="submit" form="editor-personalizado" variante="primario" ocupado={f.state !== "idle"} disabled={enviando}>
            {m ? "Salvar" : "Criar"}
          </Botao>
        </>
      }
    >
      <f.Form id="editor-personalizado" method="post" className="space-y-4">
        <input type="hidden" name="intent" value={m ? "salvar" : "criar"} />
        {m && <input type="hidden" name="id" value={m.id} />}
        <input type="hidden" name="image_url" value={imagem} />
        {f.data && !f.data.ok && (
          <p role="alert" className="text-[0.85rem] text-brand dark:text-glow">
            {f.data.erro ?? "Confira os campos marcados."}
          </p>
        )}
        <div className="flex items-center justify-center gap-6 rounded-xl bg-sunken p-4">
          {[18, 32].map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 font-bold">
              Seu nome <GlifoEmblema imagem={imagem || null} emoji={emoji} nome="Prévia" tamanho={t} />
            </span>
          ))}
        </div>
        <Campo rotulo={fixo ? "Nome (o check-in usa este nome; não muda)" : "Nome"} erro={erros.name}>
          <input name="name" defaultValue={m?.nome ?? ""} readOnly={fixo} required className={CAMPO} />
        </Campo>
        <Campo rotulo="Descrição" erro={erros.description}>
          <textarea name="description" defaultValue={m?.descricao ?? ""} rows={2} className={`${CAMPO} h-auto py-2`} />
        </Campo>
        <Campo rotulo="Emoji (aparece quando não há imagem)" erro={erros.emoji}>
          <input name="emoji" value={emoji} onChange={(e) => setEmoji(e.target.value)} className={`${CAMPO} w-28`} />
        </Campo>
        <EnvioImagem pasta="emblemas" rotulo="Ou imagem: PNG, WebP ou GIF quadrada, de 64 a 512 px, até 2 MB" erro={erros.image_url} onUrl={setImagem} onOcupado={setEnviando} />
        {imagem && (
          <Botao variante="fantasma" onClick={() => setImagem("")}>
            Tirar a imagem
          </Botao>
        )}
      </f.Form>
    </Janela>
  );
}
