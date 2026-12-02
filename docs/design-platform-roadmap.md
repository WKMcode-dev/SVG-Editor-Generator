# Plataforma de design — escopo e progresso

Objetivo: evoluir o SVG Editor Generator para uma plataforma de design com identidade própria inspirada no Notion. Sem IA, assinatura ou bloqueio de funcionalidades por plano no aplicativo.

## Implementado nesta etapa

- Interface clara com superfícies neutras, bordas discretas e destaque azul moderado.
- Abas Design e Dev no inspetor; seleção e desenho continuam disponíveis em ambas.
- Inspeção da seleção visível: posição, dimensões, preenchimento, borda e opacidade.
- Intervalos entre duas caixas nos eixos X/Y. Um valor negativo indica sobreposição das projeções nesse eixo; não significa interseção dos caminhos.
- SVG da seleção, CSS para dimensionar um elemento de imagem e cores extraídas em JSON com campos `$type` e `$value`.
- Copiar e exportar os três formatos pela ponte web/Tauri, com tratamento de cancelamento e erro.
- Exportação de fontes booleanas isoladas sem modificar o documento, ou do grupo com sua estrutura editável.

O CSS não reconstrói formas como elementos HTML. O SVG conserva a representação vetorial existente. Os tokens são uma extração das cores da seleção, não variáveis vinculadas. A inspeção usa os limites geométricos alinhados aos eixos; os limites de exportação seguem o exportador existente, incluindo margens de contorno e efeitos. A inspeção não bloqueia comandos de edição.

## Próximas etapas

| Área        | Trabalho restante                                                                        |
| ----------- | ---------------------------------------------------------------------------------------- |
| Documentos  | Páginas reais, frames e hierarquia de contêineres; migração e persistência do modelo     |
| Vetores     | Ferramenta caneta, curvas Bézier editáveis e alças; importação editável de curvas livres |
| Texto       | Camadas de texto, tipografia e fontes                                                    |
| Layout      | Auto Layout, constraints, distribuição e dimensionamento dos contêineres                 |
| Aparência   | Gradientes, máscaras e configuração ampliada de efeitos                                  |
| Bibliotecas | Componentes, instâncias, variantes e variáveis vinculadas                                |
| Dev         | Tokens vinculados, referências de componentes e geração de código de layout              |
| Protótipos  | Conexões, estados, transições e apresentação                                             |
| Histórico   | Versões nomeadas e restauração de documentos                                             |
| Colaboração | Backend, comentários, permissões e sincronização simultânea                              |

Essas áreas ainda não estão implementadas. Esta etapa não representa equivalência completa ao Figma. Compatibilidade nativa com arquivos `.fig` também não foi implementada.

## Evidência e ferramentas

Foi lida a skill `reverse-engineer-anything` do REA. Ela orienta usar ferramentas normais para análise de repositórios com código-fonte completo. Esta implementação foi baseada no código do SVG Editor Generator, sem análise de binários ou do código interno do Figma. REA/Ghidra não foram instalados ou executados nesta etapa. Comportamentos que precisem de investigação do aplicativo de referência continuam pendentes.

## Verificação

Executar `npm test`, `npm run test:desktop`, `npm run build:web`, `npm run format:check` e `npm run test:ui`. Os testes novos verificam cálculos com coordenadas negativas, margens de exportação, cores desabilitadas, camadas ocultas, grupos booleanos e ausência de mutação do documento.

A compilação e a execução nativas no WebView2 precisam ser confirmadas no Windows. Testes da ponte de exportação não substituem a compilação Rust nem o teste do seletor nativo de arquivos.

## Resultado desta entrega

- `npm test`: 57 testes aprovados.
- `npm run test:desktop`: 6 testes da ponte aprovados.
- `npm run test:ui`: 12 cenários/scripts aprovados em Chromium headless, incluindo o novo painel Dev e viewport de 390 px.
- `npm run build:web`, `npm run format:check` e `git diff --check`: aprovados.
- Compilação Windows/Rust e execução no WebView2: não realizadas neste ambiente.

Para testar a versão web do pacote: execute `npm ci` e `npm run dev:web`; abra `http://127.0.0.1:8080`. A pasta `dist` também contém o build web já compilado e deve ser servida por HTTP, não aberta diretamente como arquivo.
