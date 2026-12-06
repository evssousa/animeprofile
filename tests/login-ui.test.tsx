import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import LoginPage from "~/routes/login";
import { UserMenu, UserMenuDrawer } from "~/components/layout/UserMenu";

// O componente da rota espera props geradas pelo roteador; no teste só importa `actionData`.
const Login = LoginPage as unknown as (p: { actionData?: unknown; loaderData?: { modo: string } }) => React.ReactElement;

async function render(element: React.ReactElement) {
  const handler = createStaticHandler([{ path: "/login", Component: () => element }]);
  const context = await handler.query(new Request("https://animeprofile.com.br/login"));
  if (context instanceof Response) throw new Error("redirecionou");
  return renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, context)} context={context} />).replace(/<!-- -->/g, "");
}

describe("página /login", () => {
  it("mostra o formato do antigo: título, aviso das contas, Google desativado, e-mail, senha com olho e rodapé", async () => {
    const html = await render(<Login actionData={undefined} loaderData={{ modo: "fechado" }} />);
    expect(html).toContain("Entrar na conta");
    expect(html).not.toContain("Continue de onde parou."); // o formulário sobe: sem título nem subtítulo na tela
    expect(html).toMatch(/<h1 class="sr-only">Entrar na conta<\/h1>/); // o título continua para leitores de tela
    expect(html).toContain("As contas da comunidade voltam em breve");
    expect(html).toContain("Continuar com Google");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>/);
    expect(html).toContain("Em breve");
    expect(html).toContain('name="usuario"');
    expect(html).toContain("E-mail ou usuário");
    expect(html).toContain('name="senha"');
    expect(html).toContain('type="password"');
    expect(html).toContain("Mostrar senha");
    expect(html).toContain("Ainda não tem conta? O cadastro de contas novas volta em breve.");
    expect(html).toContain("Termos de Uso");
    expect(html).not.toContain("Criar ou recuperar senha"); // fechado: só a equipe entra
    expect(html).not.toContain("Cadastre-se");
  });

  it("mostra o erro devolvido pela ação e devolve o e-mail digitado, nunca a senha", async () => {
    const html = await render(<Login actionData={{ erro: "credenciais", email: "alguem@exemplo.com" }} loaderData={{ modo: "fechado" }} />);
    expect(html).toContain("E-mail ou senha incorretos.");
    expect(html).toContain('value="alguem@exemplo.com"');
    const bloqueado = await render(<Login actionData={{ erro: "bloqueado", email: "" }} loaderData={{ modo: "fechado" }} />);
    expect(bloqueado).toContain("Muitas tentativas. Espere 15 minutos e tente de novo.");
  });
});

describe("página /login com a abertura ligada", () => {
  it("dá boas-vindas e oferece criar ou recuperar a senha", async () => {
    const html = await render(<Login actionData={undefined} loaderData={{ modo: "lista" }} />);
    expect(html).toContain("Bem-vindo de volta!");
    expect(html).toContain('href="/esqueci-senha"');
    expect(html).not.toContain("voltam em breve");
  });
  it("explica quem ainda não foi liberado", async () => {
    const html = await render(<Login actionData={{ erro: "fora_da_lista", email: "a@b.c" }} loaderData={{ modo: "lista" }} />);
    expect(html).toContain("próximas levas");
  });
});

describe("menu do usuário no servidor", () => {
  it("nasce escondido e sem dados (o estado vem do navegador, só com o cookie marcador)", async () => {
    const html = await render(
      <>
        <UserMenu />
        <UserMenuDrawer onNavigate={() => {}} />
      </>,
    );
    expect(html).toContain("logado:flex!");
    expect(html).toContain("logado:block!");
    expect(html).not.toContain("Administração"); // só aparece depois de /api/eu confirmar o papel admin
    expect(html).not.toContain("@");
  });
});
