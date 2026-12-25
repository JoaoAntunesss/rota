// Ponto de partida para qualquer campeão, por classe. Não são estatísticas: são escolhas comuns.
const R = (nome, estilo, segundo, ...runas) => ({ nome, estilo, segundo, runas });
const B = {
  mago: { feiticos: [4, 14], inicio: [1056, 2003], nucleo: [6655, 4645, 3157], depois: [3089, 3135, 3165, 3102], botas: [3020, 3158], runas: [
    R('Eletrocutar', 8100, 8200, 8112, 8143, 8140, 8106, 8226, 8210, 5008, 5008, 5011), R('Cometa', 8200, 8300, 8229, 8226, 8210, 8237, 8345, 8347, 5007, 5008, 5011)] },
  assassinoAP: { feiticos: [4, 14], inicio: [1056, 2003], nucleo: [3152, 4645, 3157], depois: [3089, 3135, 3100, 3102], botas: [3020, 3158], runas: [
    R('Eletrocutar', 8100, 8000, 8112, 8143, 8140, 8106, 9111, 8014, 5008, 5008, 5011), R('Conquistador', 8000, 8100, 8010, 9111, 9105, 8014, 8143, 8106, 5008, 5008, 5011)] },
  assassinoAD: { feiticos: [4, 14], inicio: [1055, 2003], nucleo: [3142, 6697, 6694], depois: [3814, 6698, 3156, 3026], botas: [3158, 3047], runas: [
    R('Eletrocutar', 8100, 8200, 8112, 8143, 8140, 8135, 8233, 8232, 5008, 5008, 5011), R('Primeiro ataque', 8300, 8100, 8369, 8304, 8345, 8347, 8143, 8135, 5008, 5008, 5011)] },
  atirador: { feiticos: [4, 7], inicio: [1055, 2003], nucleo: [6672, 3031, 3094], depois: [3036, 3072, 3026, 3046], botas: [3006, 3047], runas: [
    R('Ritmo fatal', 8000, 8400, 8008, 8009, 9104, 8014, 8473, 8451, 5005, 5008, 5001), R('Pressione o ataque', 8000, 8300, 8005, 8009, 9103, 8014, 8304, 8345, 5005, 5008, 5001)] },
  lutador: { feiticos: [4, 12], inicio: [1055, 2003], nucleo: [3078, 3053, 6333], depois: [3071, 3026, 3742, 3156], botas: [3047, 3111], runas: [
    R('Conquistador', 8000, 8400, 8010, 9111, 9104, 8299, 8444, 8451, 5005, 5008, 5011), R('Aperto', 8400, 8000, 8437, 8446, 8444, 8451, 9111, 8299, 5005, 5008, 5011)] },
  lutadorAP: { feiticos: [4, 12], inicio: [1056, 2003], nucleo: [4633, 6653, 3157], depois: [3116, 3089, 3065, 3135], botas: [3020, 3111], runas: [
    R('Conquistador', 8000, 8400, 8010, 9111, 9105, 8299, 8473, 8451, 5008, 5008, 5011), R('Avanço da tempestade', 8200, 8400, 8230, 8226, 8210, 8236, 8473, 8451, 5008, 5008, 5011)] },
  tanque: { feiticos: [4, 12], inicio: [1054, 2003], nucleo: [3068, 6665, 3075], depois: [3143, 4401, 3110, 3065], botas: [3047, 3111], runas: [
    R('Aperto', 8400, 8300, 8437, 8446, 8429, 8451, 8345, 8347, 5007, 5001, 5011), R('Pós-choque', 8400, 8300, 8439, 8446, 8473, 8242, 8304, 8347, 5007, 5001, 5011)] },
  encantador: { feiticos: [4, 7], inicio: [3865, 2003], nucleo: [6617, 3504, 3107], depois: [6620, 6616, 3222, 2065], botas: [3158, 3009], runas: [
    R('Aery', 8200, 8400, 8214, 8226, 8210, 8237, 8463, 8453, 5007, 5008, 5001), R('Guardião', 8400, 8300, 8465, 8463, 8473, 8453, 8345, 8347, 5007, 5001, 5011)] },
  guarda: { feiticos: [4, 14], inicio: [3865, 2003], nucleo: [3190, 3109, 3050], depois: [3110, 3075, 4401, 3143], botas: [3047, 3111], runas: [
    R('Pós-choque', 8400, 8300, 8439, 8463, 8473, 8242, 8306, 8347, 5007, 5001, 5011), R('Aprimoramento glacial', 8300, 8400, 8351, 8306, 8345, 8347, 8463, 8473, 5007, 5001, 5011)] }
};
const ROTAS = { TOP: 'Topo', JUNGLE: 'Selva', MIDDLE: 'Meio', BOTTOM: 'Atirador', UTILITY: 'Suporte' };
function classe(c) {
  const [t] = c.tags, mag = c.ap > c.ad;
  if (t === 'Marksman') return 'atirador';
  if (t === 'Support') return mag || !c.tags.includes('Tank') ? (c.tags.includes('Tank') ? 'guarda' : 'encantador') : 'guarda';
  if (t === 'Mage') return 'mago';
  if (t === 'Assassin') return mag ? 'assassinoAP' : 'assassinoAD';
  if (t === 'Tank') return 'tanque';
  return mag ? 'lutadorAP' : 'lutador';
}
function rotaBase(c) { return { atirador: 'BOTTOM', encantador: 'UTILITY', guarda: 'UTILITY', mago: 'MIDDLE', assassinoAP: 'MIDDLE', assassinoAD: 'MIDDLE' }[classe(c)] || 'TOP'; }
function sugestao(c, rota) {
  let k = classe(c); if (rota === 'UTILITY' && ['tanque', 'lutador'].includes(k)) k = 'guarda';
  const b = B[k], s = { ...b, classe: k, inicio: [...b.inicio], feiticos: [...b.feiticos] };
  if (rota === 'ARAM') { s.feiticos = [4, 32]; s.inicio = [1001, 2003]; }
  else if (rota === 'JUNGLE') { s.feiticos = [4, 11]; s.inicio = [1103, 2003]; }
  else if (rota === 'UTILITY') s.inicio = [3865, 2003];
  return s;
}
module.exports = { sugestao, rotaBase, ROTAS, B };
