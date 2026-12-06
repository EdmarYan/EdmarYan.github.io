# EdmarYan.github.io

Portfólio estático de engenharia construído em **HTML + CSS + JavaScript puro** (sem frameworks e sem etapa de build), com visual editorial monocromático inspirado em documentação técnica.

---

## Estrutura

```text
EdmarYan.github.io/
├── index.html
├── style.css
├── main.js
├── README.md
└── assets/
    ├── favicon.svg
    ├── og-cover.svg
    ├── placeholder-revitafisio.svg
    ├── placeholder-rmh.svg
    ├── placeholder-fisioterahub.svg
    ├── placeholder-fritoz.svg
    ├── placeholder-prepdata.svg
    └── placeholder-ai-tutor.svg
```

---

## Substituindo os placeholders por prints/GIFs reais

Os cards de projeto usam SVGs provisórios em `assets/placeholder-*.svg`. Para adicionar capturas reais:

1. Salve o print (`.png`/`.webp`) ou GIF (`.gif`) na pasta `assets/` (proporção recomendada `16:9`, largura `1200px` ou `800px`).
2. Atualize o atributo `src` da tag `<img>` correspondente no `index.html` (ou substitua mantendo o mesmo nome, ajustando a extensão).
3. Opcional: converta `assets/og-cover.svg` para PNG (`1200x630`) caso queira preview em redes sociais que não renderizam SVG em `og:image`.

---

## Deploy no GitHub Pages

### 1. Criar o repositório no GitHub
1. Acesse [github.com/new](https://github.com/new).
2. Em **Repository name**, digite exatamente: `EdmarYan.github.io`
3. Deixe como **Public** e **não** inicialize com README (o projeto local já contém um).

### 2. Enviar os arquivos pelo Git
No diretório do projeto:

```bash
git init
git branch -M main
git add .
git commit -m "feat: portfólio estático editorial monocromático"
git remote add origin https://github.com/EdmarYan/EdmarYan.github.io.git
git push -u origin main
```

*(O arquivo `launcher.json` local já está ignorado no `.gitignore` para não subir ao repositório público.)*

### 3. Ativar o GitHub Pages
1. No repositório no GitHub, vá em **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **Deploy from a branch**.
3. Selecione a branch **`main`** e a pasta **`/ (root)`**, depois clique em **Save**.
4. Em poucos minutos o site estará disponível em: **`https://edmaryan.github.io/`**

### 4. Domínio personalizado opcional (GitHub Student Developer Pack)
Caso ative um domínio gratuito pelo **GitHub Student Developer Pack** (ex.: `.me` na Namecheap ou `.tech`):
1. Em **Settings → Pages → Custom domain**, informe seu domínio e clique em **Save** (o GitHub criará o arquivo `CNAME` automaticamente).
2. No painel DNS do registrador, aponte os registros `A` para os IPs oficiais do GitHub Pages (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) e o `CNAME` de `www` para `edmaryan.github.io`.
3. Marque **Enforce HTTPS** após a propagação DNS.

---

## Visualização local

```bash
python3 -m http.server 8089 --bind 127.0.0.1
```

Acesse `http://127.0.0.1:8089`.
