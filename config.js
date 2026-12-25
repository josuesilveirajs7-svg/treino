// Troque pelos dados do SEU projeto Firebase.
// Onde achar: console.firebase.google.com > Configurações do projeto > Geral > Seus apps > SDK (Config).
// Estes dados podem ficar públicos: quem protege tudo são as regras (firestore.rules).
// NUNCA coloque aqui uma "chave privada" ou arquivo de conta de serviço.
window.CARGA_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyAC13RjosPPW96nmtrQLr9XBW9dt-epwtI',
    authDomain: 'iron-rats.firebaseapp.com',
    projectId: 'iron-rats',
    appId: '1:768348567641:web:84c5ad3707005337c0d948'
  },
  // Só deixe true se você ativou o Google no Firebase (LEIA-ME, passo 1).
  google: true,
  // Foto do prato: chave de SITE do reCAPTCHA (LEIA-ME, passo opcional). Vazio = recurso escondido.
  fotoComida: '6LdPUVAuAAAAAD5iT91SzZTs3rdtfHzVVNB9DOa_'
};
