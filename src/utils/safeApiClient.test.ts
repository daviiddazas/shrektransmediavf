import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FRIENDLY_GENERATION_ERROR,
  FRIENDLY_RATE_LIMIT_ERROR,
  parseSafeJsonBody,
  postJsonWithRetry,
  validatePosterArtifactResponse,
  validateRadioArtifactResponse,
  validateTitlesResponse,
} from './safeApiClient';

test('parseSafeJsonBody safely rejects HTML error pages like "The page could not..." without throwing SyntaxError', () => {
  const html404 = parseSafeJsonBody(
    'The page could not be found.',
    'text/plain; charset=utf-8',
    404,
  );
  assert.equal(html404.ok, false);
  if (!html404.ok) {
    assert.equal(html404.code, 'HTML_RESPONSE');
    assert.equal(html404.userMessage, FRIENDLY_GENERATION_ERROR);
    assert.ok(!html404.userMessage.toLowerCase().includes('unexpected token'));
  }

  const doctype502 = parseSafeJsonBody(
    '<!doctype html><html><body>502 Bad Gateway</body></html>',
    'text/html',
    502,
  );
  assert.equal(doctype502.ok, false);
  if (!doctype502.ok) {
    assert.equal(doctype502.code, 'HTML_RESPONSE');
    assert.equal(doctype502.retryable, true);
  }

  const empty = parseSafeJsonBody('   ', 'application/json', 500);
  assert.equal(empty.ok, false);
  if (!empty.ok) {
    assert.equal(empty.code, 'EMPTY_RESPONSE');
    assert.equal(empty.retryable, true);
  }

  const invalidJson = parseSafeJsonBody('{broken', 'application/json', 200);
  assert.equal(invalidJson.ok, false);
  if (!invalidJson.ok) {
    assert.equal(invalidJson.code, 'INVALID_JSON');
  }

  const rateLimited = parseSafeJsonBody(
    JSON.stringify({ ok: false, error: 'Too many requests' }),
    'application/json',
    429,
  );
  assert.equal(rateLimited.ok, false);
  if (!rateLimited.ok) {
    assert.equal(rateLimited.code, 'RATE_LIMITED');
    assert.equal(rateLimited.retryable, true);
    assert.equal(rateLimited.userMessage, FRIENDLY_RATE_LIMIT_ERROR);
  }
});

test('validateTitlesResponse, validateRadioArtifactResponse, and validatePosterArtifactResponse validate schemas strictly', () => {
  assert.equal(validateTitlesResponse({ titles: ['Uno', 'Dos', 'Tres'] }).ok, true);
  assert.equal(validateTitlesResponse({ titles: [] }).ok, false);

  const validRadio = validateRadioArtifactResponse({
    groupId: 'Grupo2',
    campaignName: 'Reino sin Etiquetas',
    communicativeGoal: 'Cuestionar estereotipos de apariencia en Muy Muy Lejano.',
    stereotype: 'raza',
    characters: ['lobo', 'cerditos'],
    studentIdeas: 'Aceptar a todas las criaturas del bosque',
    narrativeStyle: 'humor_critico',
    title: 'Bata de flores y amistad',
    introNarration: 'En el bosque nadie sobra.',
    sfxCues: ['Campana mágica'],
    musicSuggestion: 'Guitarra acústica alegre',
    montageNotes: 'Mantener música suave bajo las voces.',
    criticalMessage: 'Ninguna etiqueta define tu valor.',
    slogan: 'Muy Muy Lejano te espera sin prejuicios.',
    reflectionCall: '¿Qué prejuicio dejas atrás hoy?',
    durationHint: '25 a 30 segundos',
    lines: [
      {
        characterId: 'lobo',
        speakerName: 'Lobo Feroz',
        actingInstruction: 'Relajado e irónico',
        text: 'Mi bata de flores no asusta a nadie, ven a probar las chimichangas del pantano.',
        pauseNote: 'Pausa de 0.4 s antes del cierre',
      },
      {
        characterId: 'cerditos',
        speakerName: 'Tres Cerditos',
        actingInstruction: 'Alegres',
        text: '¡En Muy Muy Lejano construimos juntos historias sin prejuicios!',
      },
    ],
  });
  assert.equal(validRadio.ok, true);

  const invalidRadio = validateRadioArtifactResponse({ title: 'Solo título' });
  assert.equal(invalidRadio.ok, false);

  const validPoster = validatePosterArtifactResponse({
    groupId: 'Grupo2',
    campaignName: 'Campaña Bosque Abierto',
    stereotype: 'raza',
    characters: ['lobo', 'dragona'],
    studentIdeas: 'Romper estereotipos sobre criaturas del cuento',
    headline: 'MÁS ALLÁ DEL CUENTO',
    slogan: 'Cada criatura merece ser escuchada sin miedo.',
    bodyMessage: 'Visita Muy Muy Lejano, disfruta el puesto del Ogro Cocinillas y descubre historias reales.',
    secondaryMessages: ['Sin prejuicios', 'Cultura viva'],
    characterQuote: 'Lobo Feroz: "La apariencia nunca cuenta toda la verdad."',
    reflectionMessage: '¿Y si miras sin etiquetas hoy?',
    visualComposition: 'Doble retrato equilibrado con contraste dorado sobre fondo nocturno.',
    designNotes: 'Contraste alto AAA en cuerpo y titular.',
    creativeAnalysis: {
      communicativeIntent: 'Invitar a cuestionar la discriminación hacia criaturas consideradas temibles.',
      questionedPrejudice: 'Racialización y alteridad en los cuentos clásicos.',
      targetAudience: 'Estudiantes y visitantes del reino.',
      intendedEmotion: 'Curiosidad y empatía.',
    },
    motif: 'mirror',
    palette: {
      bgTop: '#1f422b',
      bgBottom: '#112217',
      accent: '#e8b944',
      ink: '#faf3e1',
      badgeBg: '#7a4f1b',
    },
  });
  assert.equal(validPoster.ok, true);
  assert.equal(validatePosterArtifactResponse({ headline: 'Incompleto' }).ok, false);
});

test('postJsonWithRetry retries transient 502 HTML response and succeeds on subsequent valid JSON', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;

  globalThis.fetch = (async () => {
    calls += 1;
    if (calls === 1) {
      return new Response('The page could not be found', {
        status: 502,
        headers: { 'content-type': 'text/html' },
      });
    }
    return new Response(JSON.stringify({ ok: true, titles: ['Título A', 'Título B'] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const stages: string[] = [];
    const res = await postJsonWithRetry(
      '/api/transmedia/titles',
      { groupId: 'Grupo1' },
      {
        validator: (raw) => {
          const v = validateTitlesResponse(raw);
          return v.ok ? { ok: true, data: v.titles } : { ok: false, reason: v.reason };
        },
        maxRetries: 1,
        onStageChange: (msg) => stages.push(msg),
      },
    );

    assert.equal(calls, 2);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.data, ['Título A', 'Título B']);
    }
    assert.equal(stages.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
