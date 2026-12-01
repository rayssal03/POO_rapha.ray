# Sistema de cadastro com MongoDB

O cenário escolhido é o sistema de cadastro do projeto: clientes e funcionários compartilham dados pessoais, funcionários também possuem cargo, e produtos possuem nome e preço. O script [cadastro_mongodb.js](./cadastro_mongodb.js) representa pessoas em `pessoas` (com o campo `tipo` para distinguir cliente de funcionário) e itens à venda em `produtos`.

O modelo de documentos do MongoDB se ajusta bem a esse domínio porque os dados relacionados de cada cadastro ficam juntos, e campos específicos — como `cargo` — podem existir apenas nos documentos que precisam deles. Essa flexibilidade facilita a evolução do sistema sem exigir alterações rígidas em tabelas e relacionamentos para cada variação. Além disso, quando o volume de dados ou acessos cresce, o MongoDB permite distribuir dados horizontalmente por sharding, opção que pode ajudar a escalar o sistema. Isso não torna NoSQL sempre superior a um banco relacional: aqui, a escolha é adequada pela variedade simples de cadastros e pela possibilidade de crescimento.

## Como executar

Abra o arquivo em uma sessão do [mongosh](https://www.mongodb.com/docs/mongodb-shell/) conectado ao MongoDB e execute:

```text
load("C:\\caminho\\para\\cadastro_mongodb.js")
```

O script cria ou atualiza as regras de validação das coleções `pessoas` e `produtos`, cria índices e insere registros de demonstração de forma idempotente. Os exemplos de consulta e relatório são exibidos no terminal. Para usar as funções de cadastro, consulta, atualização e remoção, consulte os exemplos no final do script. A remoção é apenas definida como função e não é executada automaticamente.
