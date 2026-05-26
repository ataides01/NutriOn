# NutriOn

Sistema web para nutricionistas acompanharem pacientes, avaliacoes antropometricas e planos alimentares.

## Modulos do MVP

- Pacientes: dados de contato, objetivo, historico clinico, alergias, preferencias e restricoes.
- Avaliacoes: peso, altura, percentual de gordura, cintura, quadril, IMC e observacoes.
- Dietas: calorias, macros e orientacoes por plano alimentar.
- Supabase: tabelas com RLS para cada nutricionista acessar apenas seus proprios dados.

## Configuracao

1. No Supabase, abra o SQL Editor e execute `supabase/schema.sql`.
2. Copie `.env.example` para `.env.local`.
3. Preencha `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com a chave publishable do projeto.
4. Rode `npm.cmd install` e depois `npm.cmd run dev`.

## Deploy na Vercel

Configure as variaveis abaixo no projeto da Vercel:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Depois conecte o repositorio GitHub `ataides01/NutriOn.git` e faça o deploy.

## Observacoes de seguranca

Dados de saude sao sensiveis pela LGPD. Mantenha RLS ativo, nao exponha chaves secretas no frontend e use contas autenticadas para acesso aos registros.
