# DW · Today, Politics, Upstream, Punch e Finance

Protótipo das category pages da Daily Wire num link só: https://henrique-menezzo.github.io/dw-today-politics/

Todo push na `main` publica o site sozinho em uns 2 minutos. Dá pra acompanhar em **Actions**, aqui no repo.

## Rodar na sua máquina

```
npm install
npm run dev
```

Abre em http://localhost:5173. Na barrinha de baixo troca a página, o tema e a superfície (desktop, mobile e app).

## Publicar

Antes de mexer, puxe o que o outro subiu:

```
git pull
```

Depois de mexer:

```
npm run deploy -- "o que mudou"
```

Isso faz o commit, puxa as mudanças do outro e manda pra `main`. Se preferir, `git add`, `git commit` e `git push` funcionam igual.

## Onde fica cada coisa

- `src/`: Today e Politics (React). As páginas saem dos frames do Figma convertidos em JSON, que ficam em `public/fc/` junto com as imagens.
- `public/punch/`: o Punch, cópia da página HTML do time de branding.
- `public/finance/` e `public/upstream/`: Finance e Upstream já prontos. O código deles fica em outro projeto (dw-category-pages); quem tem esse projeto do lado roda `npm run subpages` pra refazer os dois.
- `tools/`: scripts de apoio (screenshots, conversão do Figma). Nenhum deles é necessário pra rodar ou publicar.
