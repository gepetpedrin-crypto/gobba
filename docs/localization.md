# Localização do Gobba (pt-BR)

A localização é feita sobre as versões de dados efetivamente utilizadas pelo cliente. Não modificar identificadores, códigos de móveis, IDs, nomes de classes, parâmetros de interpolação ou marcação funcional.

## Inventário inicial

Execute na raiz do repositório, com o ambiente Nitro preparado:

```bash
python3 scripts/audit-localization.py
```

O relatório não altera arquivos. A fonte de textos do cliente é `nitro-assets/gamedata/ExternalTexts.json` e `UITexts.json`; os nomes e descrições de itens são fornecidos por `FurnitureData.json` e `ProductData.json`.

## Ordem

1. Interface e mensagens do cliente.
2. Nomes e descrições de produtos e móveis.
3. Categorias do catálogo, mensagens do emulador e textos de conquistas e emblemas.
4. Revisão visual e de interpolação em jogo.

Manter os dados originais como referência e aplicar traduções por chave, com fallback para textos não revisados. Usar português brasileiro e terminologia consistente (quarto, mobília, inventário, créditos, duckets, diamantes). Não alterar saldos, permissões, lógica de jogo ou identificadores durante a localização.

Após alterações no código do cliente, publicar com `bash scripts/deploy-client-production.sh`. Não voltar ao servidor de desenvolvimento para validar a tradução.
