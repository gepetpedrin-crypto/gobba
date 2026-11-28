# Gobba

Hotel privado experimental, baseado em Arcturus Morningstar + Nitro HTML5. A base externa é fixada por commit para reduzir incompatibilidades. Não é uma distribuição oficial do Habbo.

## Codespaces

Crie um Codespace com pelo menos 4 GB de RAM (8 GB recomendado para compilação). Aguarde a configuração do Docker. No terminal:

```bash
bash scripts/setup.sh
bash scripts/start.sh
```

Abra somente a porta 8000 na aba Ports, com visibilidade **Private**. O endereço de teste termina em `/?sso=123`. Esse ticket é uma credencial de demonstração conhecida, portanto nunca publique a porta. Não use este ambiente como servidor público.

```bash
bash scripts/status.sh
bash scripts/stop.sh
```

O banco fica em volume Docker; parar os serviços não apaga o progresso. Excluir o Codespace pode apagar os dados. Para exportar o banco:

```bash
bash scripts/backup.sh
```

## Estado

Protótipo jogável validado manualmente no Codespaces: autenticação de demonstração, quartos, chat, catálogo, compra de pacote, moedas e pets. A base externa possui dependências em outros repositórios; indisponibilidade ou licença de recursos pode impedir a instalação. Utilize apenas recursos gráficos cujo uso seja autorizado. O portal, a autenticação própria e a cobertura completa das funcionalidades ainda precisam de implementação ou validação. Não exponha o banco, o emulador ou o ticket de demonstração na internet.

Base: https://github.com/Holo5/nitro-docker (commit 8915ee29410f0114f734c4f43eb3199856091596). Consulte as licenças dos componentes antes de redistribuir.

## Recursos do jogo

Se a instalação ainda não tiver os dados convertidos, execute `bash scripts/assets.sh` com os serviços Nitro em funcionamento. Quando a conversão terminar (o watcher pode continuar aberto), execute em outro terminal `bash scripts/publish-assets.sh`. Para verificar os oito JSON essenciais, execute `bash scripts/check-assets.sh`. Isso não comprova a conversão completa dos sprites. Não é necessário reconverter recursos de uma instalação funcional.

## Evolução

Consulte [o roadmap](docs/roadmap.md) para arquitetura, segurança, acessibilidade e plano do cliente independente. A porta 8000 deve permanecer privada até a substituição do acesso de demonstração.
