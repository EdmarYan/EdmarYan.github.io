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
    ├── placeholder-perfil.svg
    ├── placeholder-revitafisio.svg
    ├── placeholder-rmh.svg
    ├── placeholder-fisioterahub.svg
    ├── placeholder-fritoz.svg
    ├── placeholder-prepdata.svg
    ├── placeholder-ai-tutor.svg
    └── screenshots/          # adicione aqui as capturas <projeto>-<1..3>.webp
```

---

## Adicionando foto de perfil e capturas de tela

1. **Foto de perfil:** salve sua foto em `assets/foto-perfil.webp` (quadrada, recomendada `480x480` ou `240x240`, cor natural). Enquanto o arquivo não existir, a página exibe automaticamente `assets/placeholder-perfil.svg`.
2. **Capturas dos projetos (1 a 3 por projeto):** salve em `assets/screenshots/` seguindo o padrão:
   - `revitafisio-1.webp`, `revitafisio-2.webp`, `revitafisio-3.webp`
   - `rmh-1.webp`, `rmh-2.webp`, `rmh-3.webp`
   - `fisioterahub-1.webp`, `fisioterahub-2.webp`, `fisioterahub-3.webp`
   - `fritoz-1.webp`, `fritoz-2.webp`, `fritoz-3.webp`
   - `prepdata-1.webp`, `prepdata-2.webp`, `prepdata-3.webp`
   - `ai-tutor-1.webp`, `ai-tutor-2.webp`, `ai-tutor-3.webp`
3. O JavaScript detecta automaticamente as imagens existentes (de `-1.webp` até `-3.webp`), atualiza a miniatura do card e habilita a galeria no lightbox com setas, contador e navegação por teclado. Projetos sem capturas continuam exibindo seu placeholder SVG sem quebrar o layout.

---

## Deploy no GitHub Pages

1. No repositório `EdmarYan/EdmarYan.github.io` em **Settings → Pages**, configure **Deploy from a branch** → **`main`** / **`/ (root)`**.
2. Para atualizar após adicionar suas imagens:

```bash
git add .
git commit -m "feat: evolui portfólio com foto, galeria e filtros interativos"
git push origin main
```

*(O arquivo `launcher.json` local já está ignorado no `.gitignore` para não subir ao repositório público.)*

### Domínio personalizado opcional (GitHub Student Developer Pack)
Caso ative um domínio gratuito pelo **GitHub Student Developer Pack** (ex.: `.me` na Namecheap ou `.tech`):
1. Em **Settings → Pages → Custom domain**, informe seu domínio e clique em **Save**.
2. No DNS do registrador, aponte os registros `A` para os IPs oficiais do GitHub Pages (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) e o `CNAME` de `www` para `edmaryan.github.io`.
3. Marque **Enforce HTTPS** após a propagação DNS.

---

## Visualização local

```bash
python3 -m http.server 8089 --bind 127.0.0.1
```

Acesse `http://127.0.0.1:8089`.
