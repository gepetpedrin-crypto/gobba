# Gobba — evolução do hotel

## Objetivo
Mundo social isométrico acessível pelo navegador, em português, com identidade própria, sem depender de Flash. Preservar o jogo existente enquanto evoluímos para um cliente independente.

## Arquitetura
- Arcturus: regras do jogo, quartos, inventário e economia; manter versão fixada inicialmente.
- MariaDB: dados persistentes; migrações versionadas e backups antes de alterações.
- Nitro: cliente transitório; configurações e customizações versionadas no Gobba, sem modificar arquivos gerados manualmente.
- Gateway: entrada HTTPS/WSS única, sem expor banco ou portas internas.
- Portal futuro: cadastro, login, recuperação de conta, sessão segura e emissão de tickets de jogo aleatórios e de curta validade. Não usar ticket 123 fora do ambiente privado.
- Cliente próprio futuro: TypeScript, renderização isométrica 2D, interface responsiva e camada de protocolo separada. Primeiro validar compatibilidade com o emulador em um protótipo independente.

## Entregas
1. Reprodutibilidade: scripts de preparação, publicação e verificação dos recursos; validar em Codespaces sem apagar dados existentes.
2. Identidade e autenticação: contas próprias, senhas com hash seguro, sessão HttpOnly, proteção contra abuso e tickets de uso único; retirar acesso de demonstração antes de elevar privilégios.
3. Portal e administração: gestão de contas e moedas com autorização no servidor e registro das alterações; interface em PT-BR.
4. Acessibilidade: navegação por teclado no portal, contraste, foco visível, escala de interface, texto legível, redução de animação e chat acessível; testar desktop e celular, inclusive equipamentos modestos.
5. Segurança pública: moderação, denúncias, bloqueios, proteção de menores, privacidade e revisão das licenças de código e recursos gráficos. Não publicar a instalação experimental.
6. Cliente próprio: protótipo com conexão, movimentação, chat e quarto; testes de protocolo, desempenho e paridade antes de substituir Nitro.
7. Hospedagem: servidor permanente, monitoramento, backups restauráveis e implantação com rollback.

## Evidência atual
Testes manuais relatados: login de demonstração, quartos, chat, catálogo, compra de pacote, moedas e pets. Há traduções ausentes e desalinhamentos. Não há certificação completa do catálogo, persistência, acessibilidade ou segurança. O Codespaces é ambiente de desenvolvimento, não hospedagem pública permanente.
