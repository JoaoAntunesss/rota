// Perguntas do quiz. Países: código, capital em português, capital em inglês (uma só quando é igual). Os nomes dos países vêm do sistema.
const QPAISES = `pt Lisboa/Lisbon|es Madrid|fr Paris|de Berlim/Berlin|it Roma/Rome|gb Londres/London|ie Dublin|nl Amesterdão/Amsterdam|be Bruxelas/Brussels|ch Berna/Bern|at Viena/Vienna|dk Copenhaga/Copenhagen|se Estocolmo/Stockholm|no Oslo|fi Helsínquia/Helsinki|is Reiquiavique/Reykjavik|pl Varsóvia/Warsaw|cz Praga/Prague|sk Bratislava|hu Budapeste/Budapest|ro Bucareste/Bucharest|bg Sófia/Sofia|gr Atenas/Athens|hr Zagreb|si Liubliana/Ljubljana|rs Belgrado/Belgrade|ba Sarajevo|al Tirana|mk Escópia/Skopje|me Podgorica|ee Talin/Tallinn|lv Riga|lt Vílnius/Vilnius|by Minsk|ua Kiev/Kyiv|md Quixinau/Chisinau|ru Moscovo/Moscow|mt Valeta/Valletta|cy Nicósia/Nicosia|tr Ancara/Ankara|ge Tbilíssi/Tbilisi|am Erevan/Yerevan|az Bacu/Baku|us Washington|ca Otava/Ottawa|mx Cidade do México/Mexico City|gt Cidade da Guatemala/Guatemala City|cu Havana|jm Kingston|do Santo Domingo|cr San José|pa Cidade do Panamá/Panama City|br Brasília|ar Buenos Aires|cl Santiago|uy Montevideu/Montevideo|py Assunção/Asunción|pe Lima|ec Quito|co Bogotá|ve Caracas|ma Rabat|dz Argel/Algiers|tn Tunes/Tunis|eg Cairo|sn Dakar|cv Praia|gw Bissau|gh Acra/Accra|ng Abuja|cm Iaundé/Yaoundé|ao Luanda|mz Maputo|ke Nairóbi/Nairobi|et Adis Abeba/Addis Ababa|mg Antananarivo|na Windhoek|zw Harare|sa Riade/Riyadh|ae Abu Dhabi|qa Doha|jo Amã/Amman|lb Beirute/Beirut|iq Bagdade/Baghdad|ir Teerão/Tehran|pk Islamabade/Islamabad|in Nova Deli/New Delhi|np Catmandu/Kathmandu|bd Daca/Dhaka|kz Astana|mn Ulan Bator/Ulaanbaatar|cn Pequim/Beijing|jp Tóquio/Tokyo|kr Seul/Seoul|kp Pyongyang|vn Hanói/Hanoi|th Banguecoque/Bangkok|kh Phnom Penh|ph Manila|my Kuala Lumpur|id Jacarta/Jakarta|au Camberra/Canberra|nz Wellington|fj Suva`.split('|').map(l => { const i = l.indexOf(' '), [pt, en] = l.slice(i + 1).split('/'); return { c: l.slice(0, i), cap: [pt, en || pt] }; });
// Cada linha: pergunta em português ; pergunta em inglês ; resposta certa ; três erradas. Com "a/b" a resposta muda com a língua.
const QTXT = {
  jogos: `Que empresa criou o Minecraft?;Which company created Minecraft?;Mojang;Epic Games;Valve;Ubisoft
Em que cidade se passa o GTA V?;In which city is GTA V set?;Los Santos;Vice City;Liberty City;San Fierro
Quem é o herói de The Witcher 3?;Who is the hero of The Witcher 3?;Geralt;Ezio;Kratos;Arthur Morgan
De que série é o Kratos?;Which series is Kratos from?;God of War;Dark Souls;Devil May Cry;Darksiders
Que estúdio fez o Elden Ring?;Which studio made Elden Ring?;FromSoftware;CD Projekt Red;Bethesda;Capcom
De que série é o Master Chief?;Which series is Master Chief from?;Halo;Gears of War;Destiny;Doom
Quem faz o Counter-Strike 2?;Who makes Counter-Strike 2?;Valve;Activision;Riot Games;Electronic Arts
Quem faz o Rainbow Six Siege?;Who makes Rainbow Six Siege?;Ubisoft;Activision;Bungie;Valve
Como se chama o irmão do Mario?;What is Mario's brother called?;Luigi;Wario;Toad;Yoshi
Como se chama o herói de The Legend of Zelda?;What is the hero of The Legend of Zelda called?;Link;Zelda;Ganon;Epona
Qual é o n.º 1 da Pokédex?;Who is number 1 in the Pokédex?;Bulbasaur;Pikachu;Charmander;Squirtle
Como se chama a cidade submersa de BioShock?;What is BioShock's underwater city called?;Rapture;Columbia;Dunwall;Arkham
Em que jogo aparece a GLaDOS?;Which game features GLaDOS?;Portal;Half-Life;Mass Effect;System Shock
Quem controlas na história de Red Dead Redemption 2, desde o início?;Who do you play from the start of Red Dead Redemption 2?;Arthur Morgan;Dutch van der Linde;Micah Bell;Sadie Adler
De que país é a CD Projekt Red?;Which country is CD Projekt Red from?;Polónia/Poland;Suécia/Sweden;Alemanha/Germany;Chéquia/Czechia
Quem criou o Tetris?;Who created Tetris?;Alexey Pajitnov;Shigeru Miyamoto;Hideo Kojima;Gabe Newell
Quem criou o Metal Gear?;Who created Metal Gear?;Hideo Kojima;Shigeru Miyamoto;Masahiro Sakurai;Hidetaka Miyazaki
Em que ano saiu o League of Legends?;When was League of Legends released?;2009;2006;2012;2014
Em que país se passa Assassin's Creed II?;In which country is Assassin's Creed II set?;Itália/Italy;França/France;Egito/Egypt;Grécia/Greece
Quem viaja com o Joel em The Last of Us?;Who travels with Joel in The Last of Us?;Ellie;Clementine;Aloy;Lara
Quem faz o Fortnite?;Who makes Fortnite?;Epic Games;Activision;Blizzard;Mojang
De que série é a Lara Croft?;Which series is Lara Croft from?;Tomb Raider;Uncharted;Horizon;Resident Evil
De que série é o Nathan Drake?;Which series is Nathan Drake from?;Uncharted;Far Cry;Tomb Raider;Just Cause
Que estúdio fez o Hollow Knight?;Which studio made Hollow Knight?;Team Cherry;Supergiant Games;Playdead;Mojang
Que estúdio fez o Hades?;Which studio made Hades?;Supergiant Games;Team Cherry;Larian Studios;Obsidian
Que estúdio fez o Baldur's Gate 3?;Which studio made Baldur's Gate 3?;Larian Studios;BioWare;Obsidian;Bethesda
Que animal é o Sonic?;What animal is Sonic?;Ouriço/Hedgehog;Raposa/Fox;Gato/Cat;Equidna/Echidna
Quantas rondas tens de ganhar para vencer um jogo normal de VALORANT?;How many rounds win a standard VALORANT match?;13;10;16;21
Como se chama o rato elétrico do Ash?;What is Ash's electric mouse called?;Pikachu;Raichu;Pichu;Eevee
De que série é o Solid Snake?;Which series is Solid Snake from?;Metal Gear;Splinter Cell;Hitman;Max Payne`,
  filmes: `Quem realizou Titanic?;Who directed Titanic?;James Cameron;Steven Spielberg;Ridley Scott;Christopher Nolan
Quem realizou Inception?;Who directed Inception?;Christopher Nolan;Denis Villeneuve;David Fincher;James Cameron
Quem realizou Pulp Fiction?;Who directed Pulp Fiction?;Quentin Tarantino;Martin Scorsese;Guy Ritchie;Joel Coen
Quem realizou Jurassic Park?;Who directed Jurassic Park?;Steven Spielberg;George Lucas;James Cameron;Peter Jackson
Quem realizou O Senhor dos Anéis?;Who directed The Lord of the Rings?;Peter Jackson;Ridley Scott;Tim Burton;Sam Raimi
Quem leva o Anel até Mordor?;Who carries the Ring to Mordor?;Frodo;Pippin;Merry;Bilbo
De que equipa é o Harry Potter?;Which house is Harry Potter in?;Gryffindor;Slytherin;Hufflepuff;Ravenclaw
Quem é o Joker no filme Joker (2019)?;Who plays the Joker in Joker (2019)?;Joaquin Phoenix;Heath Ledger;Jared Leto;Jack Nicholson
Quem é o Joker em O Cavaleiro das Trevas?;Who plays the Joker in The Dark Knight?;Heath Ledger;Joaquin Phoenix;Jared Leto;Jack Nicholson
Quem é o herói de Gladiador (2000)?;Who stars in Gladiator (2000)?;Russell Crowe;Gerard Butler;Brad Pitt;Mel Gibson
Quem faz de Homem de Ferro na Marvel?;Who plays Iron Man for Marvel?;Robert Downey Jr.;Chris Evans;Chris Hemsworth;Mark Ruffalo
Quem é o Neo em Matrix?;Who plays Neo in The Matrix?;Keanu Reeves;Tom Cruise;Will Smith;Laurence Fishburne
Que comprimido toma o Neo?;Which pill does Neo take?;Vermelho/Red;Azul/Blue;Verde/Green;Branco/White
Quem é o Forrest Gump?;Who plays Forrest Gump?;Tom Hanks;Tom Cruise;Robin Williams;Kevin Costner
Quem é o Jack Sparrow?;Who plays Jack Sparrow?;Johnny Depp;Orlando Bloom;Geoffrey Rush;Jude Law
Quem é o Oppenheimer no filme de 2023?;Who plays Oppenheimer in the 2023 film?;Cillian Murphy;Matt Damon;Robert Downey Jr.;Tom Hardy
Onde se passa Avatar?;Where is Avatar set?;Pandora;Arrakis;Tatooine;Krypton
Que planeta é o centro de Dune?;Which planet is at the heart of Dune?;Arrakis;Pandora;Tatooine;Hoth
Quem é o pai do Luke Skywalker?;Who is Luke Skywalker's father?;Darth Vader;Obi-Wan Kenobi;Han Solo;Yoda
Quem é o Tyler Durden em Fight Club?;Who plays Tyler Durden in Fight Club?;Brad Pitt;Edward Norton;Matt Damon;Jared Leto
De que país é o Black Panther?;Which country is Black Panther from?;Wakanda;Sokovia;Genosha;Latveria
De que país é o filme Parasitas?;Which country is the film Parasite from?;Coreia do Sul/South Korea;Japão/Japan;China;Tailândia/Thailand
Que estúdio fez A Viagem de Chihiro?;Which studio made Spirited Away?;Studio Ghibli;Pixar;Toei Animation;DreamWorks
Que estúdio fez Toy Story?;Which studio made Toy Story?;Pixar;DreamWorks;Illumination;Studio Ghibli
Que peixe é o Nemo?;What kind of fish is Nemo?;Peixe-palhaço/Clownfish;Peixe-balão/Pufferfish;Atum/Tuna;Peixe-espada/Swordfish
Quem é o Rocky Balboa?;Who plays Rocky Balboa?;Sylvester Stallone;Arnold Schwarzenegger;Bruce Willis;Dolph Lundgren
Quem é o Exterminador Implacável?;Who plays the Terminator?;Arnold Schwarzenegger;Sylvester Stallone;Jean-Claude Van Damme;Bruce Willis
Quem é o Cooper em Interstellar?;Who plays Cooper in Interstellar?;Matthew McConaughey;Matt Damon;Christian Bale;Leonardo DiCaprio
Quem é o Django em Django Libertado?;Who plays Django in Django Unchained?;Jamie Foxx;Samuel L. Jackson;Idris Elba;Will Smith
Como se chama o pai do Simba?;What is Simba's father called?;Mufasa;Scar;Rafiki;Zazu`,
  series: `Que disciplina ensina o Walter White?;What does Walter White teach?;Química/Chemistry;Física/Physics;Biologia/Biology;Matemática/Maths
Em que cidade se passa Breaking Bad?;In which city is Breaking Bad set?;Albuquerque;Phoenix;El Paso;Denver
De que casa é "O inverno está a chegar"?;Which house says "Winter is coming"?;Stark;Lannister;Targaryen;Baratheon
Como se chama o café de Friends?;What is the café in Friends called?;Central Perk;MacLaren's;Monk's Café;Cheers
Como se chama o bar de How I Met Your Mother?;What is the bar in How I Met Your Mother called?;MacLaren's;Central Perk;Paddy's Pub;Moe's
Em que cidade se passa Stranger Things?;In which town is Stranger Things set?;Hawkins;Derry;Riverdale;Springwood
De que país é Squid Game?;Which country is Squid Game from?;Coreia do Sul/South Korea;Japão/Japan;China;Taiwan
Em que cidade se passa Peaky Blinders?;In which city is Peaky Blinders set?;Birmingham;Londres/London;Manchester;Liverpool
Como se chama o cérebro do assalto em La Casa de Papel?;Who masterminds the heist in Money Heist?;O Professor/The Professor;Berlim/Berlin;Denver;Rio
Qual é a empresa de The Office (EUA)?;What is the company in The Office (US)?;Dunder Mifflin;Initech;Sterling Cooper;Pied Piper
Que cidade fica por baixo de Piltover em Arcane?;Which city lies below Piltover in Arcane?;Zaun;Noxus;Demacia;Ionia
Quem é a irmã da Jinx em Arcane?;Who is Jinx's sister in Arcane?;Vi;Caitlyn;Mel;Sevika
Quem é o espadachim dos Chapéus de Palha?;Who is the swordsman of the Straw Hats?;Zoro;Sanji;Usopp;Franky
De que aldeia é o Naruto?;Which village is Naruto from?;Konoha;Suna;Kiri;Kumo
De que raça é o Goku?;What race is Goku?;Saiyan;Namekian;Android;Majin
Quem é o herói de Attack on Titan?;Who is the hero of Attack on Titan?;Eren Yeager;Levi Ackerman;Armin Arlert;Jean Kirstein
Quem encontra o caderno em Death Note?;Who finds the notebook in Death Note?;Light Yagami;L;Near;Mello
Quem é o Joel na série The Last of Us?;Who plays Joel in The Last of Us series?;Pedro Pascal;Oscar Isaac;Nikolaj Coster-Waldau;Josh Brolin
Como se chama a criança de The Mandalorian?;What is the child in The Mandalorian called?;Grogu;Yoda;Din;Jabba
Quem é o Sherlock na série da BBC?;Who plays Sherlock in the BBC series?;Benedict Cumberbatch;Martin Freeman;Tom Hiddleston;Jude Law
Que rainha é a figura central de The Crown?;Which queen is at the centre of The Crown?;Isabel II/Elizabeth II;Vitória/Victoria;Isabel I/Elizabeth I;Ana/Anne
Em que cidade vivem os Simpsons?;Where do the Simpsons live?;Springfield;Quahog;South Park;Langley Falls
Em que cidade vive a família de Family Guy?;Where does the family in Family Guy live?;Quahog;Springfield;South Park;Arlen
O que é o Rick ao Morty?;How is Rick related to Morty?;Avô/Grandfather;Pai/Father;Tio/Uncle;Irmão/Brother
O que faz o Dexter na polícia?;What does Dexter do for the police?;Analisa sangue/Analyses blood;Guia cães/Handles dogs;Faz retratos/Draws sketches;Atende chamadas/Takes calls
Quem é o Dr. House?;Who plays Dr. House?;Hugh Laurie;Patrick Dempsey;George Clooney;Noah Wyle
Qual é o voo que cai em Lost?;Which flight crashes in Lost?;Oceanic 815;Oceanic 316;Pan Am 103;Ajira 815
Quem é o herói das primeiras temporadas de Vikings?;Who leads the first seasons of Vikings?;Ragnar;Rollo;Uhtred;Floki
Como se chama a escola da série Wednesday?;What is the school in Wednesday called?;Nevermore;Hogwarts;Sunnydale;Bayside
Que veículo usa o Doctor Who?;What does Doctor Who travel in?;TARDIS;DeLorean;Millennium Falcon;Serenity`,
};
