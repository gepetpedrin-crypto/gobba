# Avatares originais do Gobba

Objetivo: personagens próprios, com rostos expressivos, proporções cartoon e contornos suaves coerentes com a arte do portal. Não copiar sprites ou traçar avatares existentes.

## Integração atual
CityLanding.tsx usa LayoutAvatarImageView, que chama GetAvatarRenderManager().createAvatarImage() no renderer Nitro. O identificador userFigure descreve a aparência. Isso não é uma imagem única de personagem: o renderer combina peças e ações. Os recursos da instalação atual incluem FigureData.json, FigureMap.json e HabboAvatarActions.json. Os formatos e licenças precisam ser verificados antes de produzir um pack compatível.

## Primeiro protótipo independente
- Definir uma folha de modelo com corpo, rosto, proporções, paleta e oito direções.
- Criar sprites originais de um personagem completo: parado, andando e sentado; depois aceno e demais ações.
- Definir ponto de ancoragem dos pés, dimensões uniformes, ordem de desenho e duração dos frames.
- Separar pele, cabelo, roupa e acessórios em camadas compatíveis, com variantes de cor.
- Implementar visualizador isolado para testar direções, ações, transparência e sobreposição.
- Mapear requisitos do renderer atual e decidir se um adaptador é viável ou se o cliente independente é melhor. Não substituir arquivos de produção antes de validar.
- Preservar IDs e aparência legada durante os testes; criar migração explícita quando houver modelo próprio.

## Critérios de aceitação
Aparência consistente com arte Gobba, oito direções alinhadas, caminhada sem deslizamento excessivo, roupas sem artefatos, renderização em telas pequenas, desempenho medido e origem/licença registrada para cada recurso. A primeira fase é apenas protótipo: não comprova compatibilidade do catálogo nem autorização de uso comercial da base atual.
