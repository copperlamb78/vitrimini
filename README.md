<div align="center">
  <img src="./frontend/src/assets/logo-vitrimini.png" alt="VitriMini" width="220" />

  <h3>Sua vitrine digital no ar em minutos.</h3>

  <p>
    Plataforma SaaS mobile-first para pequenos negócios venderem por encomenda e catálogo online com links públicos, <strong>VitriLink</strong>, pedidos organizados no <strong>WhatsApp</strong> e pagamento integrado via <strong>Mercado Pago</strong> (Pix e Cartão).
  </p>

  <p>
    <a href="https://vitrimini.com.br"><strong>Acessar vitrimini.com.br</strong></a>
  </p>

  <p>
    <a href="#funcionalidades">Funcionalidades</a> •
    <a href="#previa-em-acao">Prévia</a> •
    <a href="#planos-e-assinaturas">Planos</a> •
    <a href="#arquitetura">Arquitetura</a> •
    <a href="#seguranca-e-appsec">Segurança</a> •
    <a href="#como-rodar-localmente">Como Rodar</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-0F172A?style=for-the-badge&logo=react&logoColor=E11D48" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-1E293B?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.7" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=E11D48" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Express-4.21-1E293B?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
    <img src="https://img.shields.io/badge/Prisma-6.1-0F172A?style=for-the-badge&logo=prisma&logoColor=059669" alt="Prisma ORM" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-059669?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase RLS" />
    <img src="https://img.shields.io/badge/Cloudflare-Pages_%2B_R2-E11D48?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare Pages & R2" />
  </p>
</div>

---

## Sobre o Produto

O **VitriMini** elimina a fricção de plataformas complexas de e-commerce para confeitarias, restaurantes, lojas de roupas, cestas artesanais e negócios locais. Em poucos minutos, o lojista publica sua vitrine pronta para bio do Instagram e WhatsApp:

- **Vitrines públicas & VitriLink:** URL dedicada (`/c/:slug`) com identidade visual personalizável (6 paletas de cores) e página de links para bio (`/:slug/links`).
- **Checkout híbrido (WhatsApp + Mercado Pago):** o cliente escolhe itens, data/turno de entrega ou retirada e finaliza pelo **WhatsApp** ou paga online com **Pix** e **Cartão** via **Mercado Pago**.
- **Acompanhamento de pedidos:** página pública de rastreio (`/pedido/:trackingCode`) com proteção de dados (LGPD-safe) e histórico em `/meus-pedidos`.
- **Painel de gestão completo (`ManagePage`):** controle de produtos, pedidos em tempo real, área **Financeiro** (toggles para Pix/Cartão e cálculo/fallback de taxas), analytics e kit de divulgação.
- **SEO & Operação:** landing page principal e páginas de nicho pré-renderizadas, `sitemap.xml` dinâmico, Open Graph dinâmico via Cloudflare Pages Functions, FAQ, Termos/Privacidade e **Modo Suporte** no Super Admin (`painel.vitrimini.com.br`).

---

<h2 id="previa-em-acao">Prévia em Ação</h2>

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./screenshots/02a-vitrine-topo-desktop.png" alt="Vitrine Pública VitriMini" />
      <br />
      <sub><strong>Vitrine Pública</strong> — Catálogo mobile-first com busca, temas e datas de entrega</sub>
    </td>
    <td align="center" width="33%">
      <img src="./screenshots/02b-vitrine-checkout-desktop.png" alt="Checkout e Pagamento VitriMini" />
      <br />
      <sub><strong>Checkout & Pagamento</strong> — Pedidos via WhatsApp ou Pix/Cartão no Mercado Pago</sub>
    </td>
    <td align="center" width="33%">
      <img src="./screenshots/05a-painel-produtos-desktop.png" alt="Painel de Gestão VitriMini" />
      <br />
      <sub><strong>Painel de Gestão</strong> — Edição rápida de produtos, estoque, pedidos e financeiro</sub>
    </td>
  </tr>
</table>

> **Material de demonstração adicional:** posters e vídeos de demonstração da vitrine e do painel também estão disponíveis em [`frontend/public/videos/`](./frontend/public/videos/) (`cliente-poster.webp`, `painel-poster.webp`) e mais capturas desktop/mobile em [`screenshots/`](./screenshots/).

---

<h2 id="funcionalidades">Funcionalidades Principais</h2>

### Experiência do Lojista
- **Criador guiado (`/criar` — `CreatorPage`):** configuração de loja, upload de logo, paleta de cores, regras de sinal (`0%`, `50%`, `100%`), pedido mínimo e agenda de entregas.
- **Gestão centralizada (`/painel/:catalogId` — `ManagePage`):**
  - Gestão de produtos (disponibilidade, ordenação, descrições e fotos otimizadas).
  - Gestão de pedidos (`PENDING` → `PREPARING` → `OUT_FOR_DELIVERY` → `COMPLETED` / `CANCELLED`) com aviso sonoro opcional e notificações por e-mail.
  - **Área Financeiro:** conexão OAuth com a **nova API do Mercado Pago**, toggles independentes para aceitar **Pix** e **Cartão**, cálculo de taxas e valor líquido (`mpFeeCents` / `netAmountCents`) com fallback seguro.
  - **VitriLink (`/:slug/links`):** cartão de links configurável para bio do Instagram.
- **Super Admin & Modo Suporte:** painel administrativo dedicado (`painel.vitrimini.com.br` / `/super-admin`) com métricas financeiras, radar de expiração, logs de auditoria e **Modo Suporte** (`ImpersonationBanner`) para atendimento assistido ao lojista.

### Experiência do Cliente Final
- **Busca instantânea com debounce** (`useDebouncedValue`) e carregamento progressivo.
- **Carrinho inteligente** com validação de pedido mínimo e cálculo automático de sinal.
- **Rastreio público (`/pedido/:trackingCode`):** acompanhamento de status sem exposição de dados pessoais sensíveis.

---

<h2 id="planos-e-assinaturas">Planos e Assinaturas</h2>

Novos usuários contam com **15 dias grátis** (`isTrial`) com recursos Pro liberados para testar a plataforma antes de assinar.

| Plano | Código | Ciclo | Valor | Destaques |
| :--- | :--- | :--- | :--- | :--- |
| **Essencial Mensal** | `ESSENTIAL_30` | Mensal (30 dias) | **R$ 9,90** | Vitrine pública, VitriLink, gestão de produtos e pedidos via WhatsApp |
| **Pro Mensal** | `PRO_30` | Mensal (30 dias) | **R$ 14,90** | Tudo do Essencial + pagamento online automático via **Mercado Pago (Pix e Cartão)** e assinatura recorrente |
| **Pro Anual** | `PRO_365` | Anual (12 meses) | **R$ 149,00** | Todos os recursos Pro com cobrança anual |

> Suporta pagamento avulso via **Pix** (Orders API v2) e assinatura recorrente no **Cartão** (Mercado Pago Preapproval) com controle de renovação automática e cancelamento pelo painel.

---

<h2 id="arquitetura">Arquitetura</h2>

```mermaid
flowchart LR
    C["Cliente / Vitrine Mobile-First"] --> FE["Frontend (React 19 + Vite)\nCloudflare Pages + Functions"]
    FE --> API["API Backend (Node.js + Express + Prisma)"]

    API --> DB["Supabase PostgreSQL\nRow-Level Security (RLS)"]
    API --> R2["Cloudflare R2\nImagens WebP (Sharp + S3 SDK)"]
    API --> MP["Mercado Pago\nOrders API v2 (Pix) + OAuth (Pix/Cartão)"]
    API --> EMAIL["Brevo API v3 / SMTP\nE-mails Transacionais"]
    FE -. "Resumo do Pedido" .-> WA["WhatsApp"]
```

### Stack Tecnológica

| Camada | Tecnologias |
| :--- | :--- |
| **Front-end** | React 19, Vite 6, TypeScript 5.7, Tailwind CSS v4, React Router 7, Lucide Icons, QRCode |
| **Back-end** | Node.js, Express 4.21, TypeScript 5.7, Prisma ORM 6.1, Zod 4.6, Sharp 0.35, Multer 1.4 |
| **Banco de Dados** | Supabase PostgreSQL (Transaction Pooler porta `6543` + Direct URL porta `5432`) com **RLS** |
| **Storage de Mídia** | Cloudflare R2 (`@aws-sdk/client-s3`) com conversão em memória para WebP (`<= 900x900`) |
| **Pagamentos** | Mercado Pago (Orders API v2 para Pix, OAuth de lojistas e Preapproval para assinaturas) |
| **Hospedagem & Edge** | Cloudflare Pages + Pages Functions (`functions/c/[slug].ts`) no front-end; Render no back-end |
| **E-mail & Dev** | Brevo API v3 (e SMTP via Nodemailer), `@ngrok/ngrok` opcional para webhooks locais |

### Performance e Otimização em Produção
- **Front-end enxuto:** code splitting por rota (`React.lazy` + `Suspense`), debounce em buscas (`useDebouncedValue`), lazy loading de imagens e proteções contra duplo clique em formulários e checkout.
- **Back-end otimizado:** compressão HTTP (`compression`), `multer.memoryStorage()` com limites estritos (`3 MB` por arquivo, máx. `25` arquivos, `fieldSize` de `512 KB`), cache em memória para `sitemap.xml` (TTL de 5 min) e cooldowns/rotinas agendadas (`cleanup.service.ts`) com exclusão em lote no R2 após carência de 30 dias.

---

<h2 id="seguranca-e-appsec">Segurança, AppSec & SEO</h2>

- **Supabase Row-Level Security (RLS):** habilitado em todas as tabelas do schema `public`, bloqueando acesso direto via PostgREST (`anon` / `authenticated`) enquanto preserva o acesso privilegiado do back-end Express + Prisma.
- **Hardening de AppSec:**
  - Validação estrita de payloads com **Zod** e verificação de assinatura binária (*magic bytes*) + `MAX_INPUT_PIXELS` no `sharp` contra *pixel flood* / *decompression bombs*.
  - Redação automática de logs (`redact.ts`) para tokens JWT, headers `Bearer`, CPF, CNPJ, cartões (validação Luhn) e chaves sensíveis.
  - Proteção contra **open redirects** e validação rigorosa de origem (`isAllowedOrigin`, `rejectUntrustedOrigin`) com `helmet` e rate limiters dedicados (`express-rate-limit` + `scanGuard`).
  - Integridade referencial preservando histórico financeiro (`CatalogPayment` com `ON DELETE SET NULL` e snapshots de loja/slug/e-mail ao excluir vitrine).
- **SEO & Conformidade:**
  - Pré-renderização estática das páginas públicas e de nicho (`scripts/prerender.mjs`) e injeção dinâmica de Open Graph + **JSON-LD escapado** em `functions/c/[slug].ts`.
  - `sitemap.xml` dinâmico (vitrines ativas) e estático, `robots.txt`, FAQ estruturado e documentos legais (`/termos` e `/privacidade`).

---

## Principais Rotas da API

| Grupo | Método | Rota | Descrição |
| :--- | :--- | :--- | :--- |
| **Health & SEO** | `GET` | `/api/health` e `/sitemap.xml` | Health check da API e sitemap dinâmico de vitrines ativas |
| **Auth** | `POST` | `/api/auth/register`, `/login`, `/refresh`, `/logout` | Autenticação JWT com rotação de refresh token e detecção de reuso |
| **Vitrines** | `POST` | `/api/catalogs` | Cria vitrine com upload para Cloudflare R2 e ativa trial ou cobrança |
| **Vitrines** | `GET` | `/api/store/:slug` | Retorna dados públicos da vitrine ativa |
| **Painel** | `GET` / `PUT` | `/api/catalogs/:id` e `/api/manage/:editToken` | Leitura e atualização da vitrine, produtos e configurações |
| **Assinaturas** | `POST` | `/api/catalogs/:id/renew` e `/subscription/card` | Renovação Pix e criação/gestão de assinatura recorrente no cartão |
| **Mercado Pago** | `GET` / `PATCH` | `/api/catalogs/:id/integrations/mercadopago/*` | OAuth do lojista, toggle de pagamento online e métodos (`Pix` / `Cartão`) |
| **Pedidos** | `POST` / `GET` | `/api/store/:slug/orders` e `/api/orders/track/:trackingCode` | Criação de pedido e rastreio público LGPD-safe |
| **Webhooks** | `POST` | `/api/webhooks/pix` e `/api/webhooks/mercadopago/orders` | Confirmação automática de assinaturas e pedidos online (HMAC) |

---

<details>
<summary><strong>Estrutura de Diretórios do Monorepo</strong></summary>

```text
VitriMini/
├── backend/
│   ├── prisma/
│   │   ├── migrations/           # Migrations SQL (RLS, MP payment methods, Super Admin, snapshots)
│   │   └── schema.prisma         # Modelos User, Catalog, Product, Order, CatalogPayment, Logs
│   ├── src/
│   │   ├── config/upload.ts      # Multer memoryStorage + validação de magic bytes
│   │   ├── controllers/          # auth, catalog, order, mp, admin
│   │   ├── middlewares/          # auth (JWT/CORS), errorHandler, rateLimitGuard
│   │   ├── repositories/         # Camada de acesso Prisma
│   │   ├── routes/               # Rotas REST da API
│   │   ├── services/             # payment, mpIntegration, mpOAuth, r2, cleanup, email, admin*
│   │   ├── utils/                # redact, crypto, validation, adminValidation, slug
│   │   └── server.ts             # Servidor Express, Helmet, Sitemap e scheduler
│   └── .env.example
├── frontend/
│   ├── functions/c/[slug].ts     # Cloudflare Pages Function (OG tags e JSON-LD dinâmico)
│   ├── public/                   # favicon, og-cover, robots.txt, sitemap.xml, videos/
│   ├── scripts/prerender.mjs     # Pré-renderização SEO de páginas públicas e de nicho
│   ├── src/
│   │   ├── assets/               # logo-vitrimini.png, logo-icon.png
│   │   ├── components/           # Componentes da vitrine, checkout, painel e admin/
│   │   ├── contexts/             # AuthContext
│   │   ├── data/                 # landingFaq, legalDocs, nichePages, siteConfig
│   │   ├── pages/                # LandingPage, CreatorPage, StorePage, ManagePage, BioLinksPage, AdminDashboardPage...
│   │   ├── services/             # api.ts, adminApi.ts
│   │   └── utils/                # seo, compressImage, useDebouncedValue, deliverySchedule...
│   └── .env.example
├── screenshots/                  # Capturas de tela desktop e mobile do produto
└── README.md
```

</details>

---

<h2 id="como-rodar-localmente">Como Rodar Localmente</h2>

### Pré-requisitos
- **Node.js** 20+
- Banco **PostgreSQL** (local ou Supabase)
- Bucket **Cloudflare R2** (para upload de imagens)

### 1. Back-end

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run dev
```

A API será iniciada em `http://localhost:3333`. Em desenvolvimento, você pode definir `MOCK_PIX=true` no `backend/.env` para simular aprovações de pagamento Pix localmente (bloqueado automaticamente quando `NODE_ENV=production`).

### 2. Front-end

Em outro terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Acesse `http://localhost:5173` no navegador. Para gerar o build de produção com pré-renderização SEO:

```bash
npm run build
```

---

<details>
<summary><strong>Variáveis de Ambiente (<code>backend/.env.example</code> e <code>frontend/.env.example</code>)</strong></summary>

#### Back-end (`backend/.env.example`)

| Variável | Finalidade |
| :--- | :--- |
| `PORT`, `NODE_ENV` | Porta do servidor Express e ambiente (`development` / `production`) |
| `FRONTEND_URL`, `BACKEND_PUBLIC_URL` | URLs públicas do front-end e da API |
| `DATABASE_URL`, `DIRECT_URL` | Connection strings PostgreSQL/Supabase (Transaction Pooler e direta para Prisma) |
| `JWT_SECRET` | Segredo de assinatura dos tokens JWT |
| `ADMIN_EMAILS` | Lista de e-mails autorizados para o painel Super Admin |
| `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | Credenciais e URL pública do Cloudflare R2 (S3-compatible) |
| `BREVO_API_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Envio de e-mails transacionais via Brevo API v3 ou SMTP |
| `MOCK_PIX`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `CATALOG_PRICE_CENTS`, `MP_PIX_FEE_PERCENT` | Configuração Mercado Pago Orders API v2 (Pix), webhooks e fallback de taxa |
| `MP_APP_ID`, `MP_CLIENT_SECRET`, `MP_OAUTH_REDIRECT_URI` | Integração OAuth do Mercado Pago para lojistas (Plano Pro) |
| `NGROK_AUTHTOKEN` | Túnel opcional em desenvolvimento para testar webhooks localmente |

#### Front-end (`frontend/.env.example`)

| Variável | Finalidade |
| :--- | :--- |
| `VITE_API_URL` | URL base da API consumida pelo front-end (ex.: `https://api.vitrimini.com.br`) |

</details>
