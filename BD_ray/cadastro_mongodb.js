// ============================================================
// SISTEMA DE CADASTRO - MONGODB
// Execute este arquivo em uma sessao do mongosh.
// Cenario: clientes, funcionarios e produtos, conforme o projeto
// Python. Os dados de exemplo sao ficticios.
// ============================================================

// ============================================================
// 1. BANCO E COLECOES
// Seleciona um banco dedicado e prepara as colecoes com validacao.
// Se ja existirem, atualiza os validadores sem apagar os dados.
// ============================================================

const banco = db.getSiblingDB("sistema_cadastro_poo");

const validacaoPessoas = {
  $jsonSchema: {
    bsonType: "object",
    oneOf: [
      {
        bsonType: "object",
        required: ["tipo", "nome", "cpf", "telefone", "email"],
        properties: {
          tipo: { enum: ["cliente"] },
          nome: { bsonType: "string", minLength: 3 },
          cpf: { bsonType: "string", minLength: 11 },
          telefone: { bsonType: "string", minLength: 8 },
          email: { bsonType: "string", pattern: ".+@.+\\..+" }
        },
        additionalProperties: true
      },
      {
        bsonType: "object",
        required: ["tipo", "nome", "cpf", "telefone", "email", "cargo"],
        properties: {
          tipo: { enum: ["funcionario"] },
          nome: { bsonType: "string", minLength: 3 },
          cpf: { bsonType: "string", minLength: 11 },
          telefone: { bsonType: "string", minLength: 8 },
          email: { bsonType: "string", pattern: ".+@.+\\..+" },
          cargo: { bsonType: "string", minLength: 2 }
        },
        additionalProperties: true
      }
    ]
  }
};

const validacaoProdutos = {
  $jsonSchema: {
    bsonType: "object",
    required: ["nome", "preco"],
    properties: {
      nome: { bsonType: "string", minLength: 3 },
      preco: {
        bsonType: ["double", "int", "long", "decimal"],
        minimum: 0
      }
    },
    additionalProperties: true
  }
};

// Cria as colecoes quando necessario ou atualiza seus validadores.
function prepararColecao(nome, validador) {
  if (!banco.getCollectionNames().includes(nome)) {
    banco.createCollection(nome, {
      validator: validador,
      validationLevel: "strict",
      validationAction: "error"
    });
    print(`Colecao '${nome}' criada.`);
    return;
  }

  const resultado = banco.runCommand({
    collMod: nome,
    validator: validador,
    validationLevel: "strict",
    validationAction: "error"
  });
  assert.commandWorked(resultado);
  print(`Validador da colecao '${nome}' atualizado.`);
}

prepararColecao("pessoas", validacaoPessoas);
prepararColecao("produtos", validacaoProdutos);

const pessoas = banco.getCollection("pessoas");
const produtos = banco.getCollection("produtos");

// ============================================================
// 2. INDICES
// CPF identifica unicamente uma pessoa; nome e preco apoiam buscas
// e ordenacao de produtos. CPF e mantido como texto, nao como numero.
// ============================================================

pessoas.createIndex({ cpf: 1 }, { unique: true, name: "cpf_unico" });
produtos.createIndex({ nome: 1 }, { name: "nome_produto" });
produtos.createIndex({ preco: 1 }, { name: "preco_produto" });

// ============================================================
// 3. DADOS DE DEMONSTRACAO
// $setOnInsert torna a carga idempotente: executar o script novamente
// nao duplica registros nem sobrescreve os dados ja existentes.
// ============================================================

[
  {
    tipo: "cliente",
    nome: "Ana Exemplo",
    cpf: "00000000001",
    telefone: "11999990001",
    email: "ana.exemplo@example.com"
  },
  {
    tipo: "funcionario",
    nome: "Bruno Exemplo",
    cpf: "00000000002",
    telefone: "11999990002",
    email: "bruno.exemplo@example.com",
    cargo: "Atendente"
  }
].forEach(function (pessoa) {
  pessoas.updateOne(
    { cpf: pessoa.cpf },
    { $setOnInsert: pessoa },
    { upsert: true }
  );
});

[
  { nome: "Caderno", preco: 19.9 },
  { nome: "Caneta", preco: 4.5 }
].forEach(function (produto) {
  produtos.updateOne(
    { nome: produto.nome },
    { $setOnInsert: produto },
    { upsert: true }
  );
});

// ============================================================
// 4. OPERACOES DE CADASTRO E CONSULTA
// As funcoes abaixo podem ser chamadas interativamente no mongosh.
// As regras de formato e campos obrigatorios sao aplicadas pelo MongoDB.
// ============================================================

function cadastrarCliente(dados) {
  const documento = Object.assign({}, dados, { tipo: "cliente" });
  return pessoas.insertOne(documento);
}

function cadastrarFuncionario(dados) {
  const documento = Object.assign({}, dados, { tipo: "funcionario" });
  return pessoas.insertOne(documento);
}

function cadastrarProduto(dados) {
  return produtos.insertOne(dados);
}

function listarCadastros() {
  return pessoas.find({}, { _id: 0 }).toArray()
    .concat(produtos.find({}, { _id: 0 }).toArray());
}

function consultarPessoaPorCpf(cpf) {
  return pessoas.findOne({ cpf: cpf }, { _id: 0 });
}

// ============================================================
// 5. ATUALIZACAO E REMOCAO
// A atualizacao altera o telefone de uma pessoa identificada pelo CPF.
// A funcao de remocao e disponibilizada, mas nao executada neste script.
// ============================================================

function atualizarTelefonePorCpf(cpf, novoTelefone) {
  return pessoas.updateOne(
    { cpf: cpf },
    { $set: { telefone: novoTelefone } }
  );
}

function removerPessoaPorCpf(cpf) {
  return pessoas.deleteOne({ cpf: cpf });
}

function removerProdutoPorNome(nome) {
  return produtos.deleteOne({ nome: nome });
}

// ============================================================
// 6. RELATORIO DE PRODUTOS
// Calcula quantidade, valor total e preco medio usando agregacao.
// ============================================================

function relatorioProdutos() {
  const resultado = produtos.aggregate([
    {
      $group: {
        _id: null,
        quantidade: { $sum: 1 },
        valorTotal: { $sum: "$preco" },
        precoMedio: { $avg: "$preco" }
      }
    },
    {
      $project: {
        _id: 0,
        quantidade: 1,
        valorTotal: 1,
        precoMedio: 1
      }
    }
  ]).toArray();

  return resultado.length > 0
    ? resultado[0]
    : { quantidade: 0, valorTotal: 0, precoMedio: 0 };
}

// ============================================================
// 7. EXECUCAO DE EXEMPLOS
// Exibe os cadastros e o relatorio. Nenhum dado e removido ou alterado.
// ============================================================

print("\n--- CADASTROS ---");
printjson(listarCadastros());

print("\n--- CONSULTA POR CPF ---");
printjson(consultarPessoaPorCpf("00000000001"));

print("\n--- RELATORIO DE PRODUTOS ---");
printjson(relatorioProdutos());

// Exemplos de uso manual no mongosh (descomentados, se desejado):
// cadastrarCliente({
//   nome: "Carla Exemplo",
//   cpf: "00000000003",
//   telefone: "11999990003",
//   email: "carla.exemplo@example.com"
// });
// cadastrarFuncionario({
//   nome: "Diego Exemplo",
//   cpf: "00000000004",
//   telefone: "11999990004",
//   email: "diego.exemplo@example.com",
//   cargo: "Gerente"
// });
// cadastrarProduto({ nome: "Estojo", preco: 12.5 });
// atualizarTelefonePorCpf("00000000001", "11988880001");
// removerPessoaPorCpf("00000000001");
// removerProdutoPorNome("Caderno");
