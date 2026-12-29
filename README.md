# Car Register

Registre as manutenções do seu carro e saiba quando é a próxima. Cada serviço tem um
próximo prazo calculado por **tempo** (meses) e/ou por **quilometragem** (km), com status
**Em dia**, **Próxima** ou **Atrasada** — no Painel, no detalhe do veículo e no histórico.

- Acesso pessoal por **e-mail e senha**; o administrador libera o acesso de outras pessoas.
- Cada usuário vê apenas os próprios veículos e manutenções (Row Level Security).
- Dados persistidos no **Supabase** (Postgres) e disponíveis em qualquer dispositivo.
- Publicado na **Vercel** (Next.js 16, TypeScript, Tailwind CSS 4).

---

## 1. Como o cálculo funciona

Para cada serviço de um veículo vale o **registro mais recente** desse serviço:

| Item | Regra |
| --- | --- |
| Próxima data prevista | data da manutenção **+** intervalo em meses (se informado) |
| Próxima km prevista | km da manutenção **+** intervalo em km (se informado) |
| **Atrasada** | a data de hoje passou da data prevista **ou** a quilometragem atual alcançou/passou a km prevista |
| **Próxima** | faltam até **30 dias** ou até **1.000 km** |
| **Em dia** | nos demais casos |

- Quando só uma dimensão foi informada, somente ela é avaliada.
- Quando as duas existem, o status considera a mais próxima de vencer.
- A quilometragem atual do veículo sobe automaticamente ao registrar uma manutenção
  (e pode ser ajustada manualmente a qualquer momento).
- Excluir ou editar um registro recalcula os prazos automaticamente (os prazos são sempre
  derivados dos registros — nada fica desatualizado).

---

## 2. Estrutura do projeto

```
app/
  (app)/                 páginas autenticadas (Painel, Veículos, detalhe, formulários)
  actions/               Server Actions (salvar/excluir veículos e manutenções, sair)
  login/page.tsx         entrada por e-mail e senha
components/              componentes de interface
lib/
  dues.ts                regra de cálculo de prazos e status  (+ testes)
  validation.ts          validação dos formulários         (+ testes)
  dates.ts               datas em ISO/UTC, soma de meses    (+ testes)
  supabase/              clientes Supabase (navegador e servidor)
  session.ts             usuário autenticado no servidor
proxy.ts                 proteção de rotas e renovação da sessão
supabase/migrations/
  0001_init.sql          tabelas, constraints, triggers e políticas de segurança (RLS)
scripts/
  mock-supabase.mjs      simulador local do Supabase (só para desenvolvimento)
```

---

## 3. Colocar no ar (Supabase + Vercel)

### 3.1 Criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com), crie um projeto novo e aguarde a criação.
2. Em **Project Settings → API**, copie:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Project API keys → anon public** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3.2 Criar as tabelas (banco de dados)

Em **SQL Editor**, cole o conteúdo de [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
e clique em **Run**. O script cria as tabelas `vehicles` e `maintenances`, os triggers e as
políticas de segurança que isolam os dados de cada usuário. Ele pode ser executado de novo sem problema.

> Quem usa o Supabase CLI também pode aplicar com `supabase db push`.

### 3.3 Criar o seu acesso

1. Em **Authentication → Sign In / Providers**, desative **Allow new users to sign up** e
   mantenha o provedor **Email** ativado.
2. Em **Authentication → Users → Add user → Create new user**, informe seu e-mail e uma senha
   (8 caracteres ou mais) e marque **Auto Confirm User**.

Depois, para dar acesso a outra pessoa, entre no site e use o menu **Usuários**.

Se **você** esquecer a senha, rode no SQL Editor:

```sql
update auth.users
set encrypted_password = extensions.crypt('NOVA-SENHA', extensions.gen_salt('bf'))
where email = 'voce@exemplo.com';
```

### 3.4 Publicar na Vercel

1. Suba este projeto para um repositório no GitHub (veja o passo a passo abaixo).
2. Em [vercel.com](https://vercel.com) → **Add New → Project** → importe o repositório.
   A Vercel reconhece o Next.js automaticamente; nenhuma configuração extra é necessária.
3. Em **Environment Variables**, adicione:

   | Nome | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL do Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave *anon public* |
   | `SUPABASE_SERVICE_ROLE_KEY` | chave *service_role* (secreta) |
   | `ADMIN_EMAIL` | o e-mail da sua conta |

4. Clique em **Deploy**. Pronto: o site está no ar e os dados são salvos no Supabase.

**Enviar o código ao GitHub:**

```bash
cd car-register
git init
git add .
git commit -m "Car Register: versão inicial"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/car-register.git
git push -u origin main
```

---

## 4. Rodar no computador (desenvolvimento)

Pré-requisitos: Node.js 20 ou mais novo.

```bash
npm install
cp .env.example .env.local     # preencha com a URL e a chave do seu projeto Supabase
npm run dev                    # http://localhost:3000
```

Para testar **sem** criar um projeto no Supabase, use o simulador local (dados em memória,
entre com `demo@exemplo.com` / `demo12345`):

```bash
# terminal 1 — simulador do Supabase (porta 54321)
npm run mock

# terminal 2 — aplicação apontando para o simulador
NEXT_PUBLIC_SUPABASE_URL=/supabase NEXT_PUBLIC_SUPABASE_ANON_KEY=local SUPABASE_PROXY_TARGET=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=local-service ADMIN_EMAIL=demo@exemplo.com npm run dev
```

O simulador é apenas para desenvolvimento: os dados somem quando ele é reiniciado.

---

## 5. Verificações automáticas

```bash
npm test          # regras de cálculo, datas e validação (Vitest)
npm run lint      # ESLint
npm run typecheck # TypeScript
npm run build     # build de produção (o mesmo usado na Vercel)
```

O script do banco também foi validado num PostgreSQL real, simulando dois usuários:
um não consegue ler, alterar nem excluir dados do outro, e visitantes sem login não
têm acesso a nada.

---

## 6. Segurança

- Todas as leituras e gravações passam pela sessão do usuário; as **políticas RLS** no
  `0001_init.sql` garantem que cada um acessa apenas os próprios veículos e manutenções.
- A sessão é validada no servidor a cada requisição (`getUser`) e renovada pelo `proxy.ts`.
- Excluir um veículo remove o histórico correspondente (com confirmação explícita na tela).
- A conta, os veículos e as manutenções de um usuário são removidos em cascata se a conta
  for excluída no Supabase.

---

## 7. Funcionalidades previstas para versões futuras

- Lembrete por e-mail quando uma manutenção estiver próxima ou atrasada (hoje os avisos
  aparecem dentro do site).
- Exportação do histórico (relatório/arquivo).
