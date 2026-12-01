# Publishing Workflow

This guide describes how to publish new articles in the `en` and `ru` locales.

## 1. Scaffold
Create the article file with the Makefile. Run it once for each language.

```bash
make new LANG=en TITLE="My Article Title" SLUG=my-article-title BLOCK=1
make new LANG=ru TITLE="Заголовок статьи" SLUG=my-article-title BLOCK=1
```

- `LANG` is `en` or `ru`.
- `SLUG` is the file name without `.md`. It must be unique in that language folder.
- `BLOCK` is the block number. If you skip it, the value is `0`.

This creates:
- `docs/en/my-article-title.md`
- `docs/ru/my-article-title.md`

## 2. Write
Edit the generated files.
- **Frontmatter**: Fill in `description` and `tags`.
- **Content**: Write your article. Translate the `ru` file if you want a Russian version.
    - *Note: If you delete the `ru` file, the language switcher will just disappear for that page.*

## 3. Build
Run the build. It also regenerates the blog lists (`docs/en/blog.md`, `docs/ru/blog.md`) and the latest posts block from the article metadata. Commit those files together with your article.

```bash
make build
```

## 4. Preview
Run the local server to check the pages and links.

```bash
make serve
```

`make serve` builds the site first and then serves it on port 8001 by default.

## 5. Check
Run the smoke test on the built site.

```bash
make smoke
```

## 6. Publish
Commit and push to GitHub. The GitHub Actions workflow runs `make build` and `make smoke` again before it deploys.
