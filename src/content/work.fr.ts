import type { CaseStudy } from "./types";

/** Version française des études de cas. Mêmes chiffres, même structure que work.en.ts. */
export const casesFr: CaseStudy[] = [
  {
    slug: "order-book",
    title: "Order Book : un moteur d'appariement, du prototype C++ à la plateforme",
    plain: "Un moteur d'appariement construit deux fois : en C++ pour mesurer sa vitesse, puis en Java 21, qui journalise chaque ordre et survit à un crash.",
    stack: "Prototype C++17 ; Java 21, Spring Boot, QuickFIX/J, FIX 4.4",
    status: "Prototype C++ : mesuré, puis archivé. Moteur Java : phases 0 à 4 et 10 terminées, 5 à 9 en cours, mesuré avec JMH et des tests de charge en boucle ouverte.",
    repos: [
      { label: "Order_Book sur GitHub", href: "https://github.com/Ahmed-Berrada/Order_Book" },
      { label: "Prototype C++ (lob-engine, archivé)", href: "https://github.com/Ahmed-Berrada/lob-engine" },
    ],
    updated: "2026-12-03",
    sections: [
      {
        id: "problem",
        blocks: [
          { t: "p", text: "Un moteur d'appariement est le cœur d'une bourse électronique. Il met en correspondance acheteurs et vendeurs qui s'accordent sur un prix, et émet les transactions qui en résultent." },
          {
            t: "p",
            text: "On lui demande trois choses : être déterministe (mêmes entrées, mêmes transactions), équitable (meilleur prix d'abord, puis premier arrivé premier servi) et rapide. Je l'ai construit deux fois. Le prototype C++, lob-engine, cherchait à quelle vitesse un carnet peut apparier, et où passe le temps. Le moteur Java cherche ce dont une plateforme a besoin : la même réponse à la même entrée pour chaque participant, aucun ordre acquitté perdu dans un crash, et une trace qui explique tout après coup. La vitesse compte, mais être juste passe d'abord.",
          },
        ],
      },
      {
        id: "constraints",
        blocks: [
          {
            t: "list",
            items: [
              "Un écrivain par carnet. L'ordre d'arrivée définit la priorité : un carnet est séquentiel par nature, et des verrous n'ajouteraient que de la gigue. En Java, chaque instrument a un thread écrivain et une file bornée, et une file pleine refuse l'ordre aussitôt (`OVERLOADED`) au lieu de mettre en attente sans limite.",
              "Des prix entiers, en ticks de 64 bits, dans les deux versions. Les flottants cassent l'égalité.",
              "Le cœur d'appariement Java est du Java pur, sans entrées-sorties. Spring en est banni par le build (maven-enforcer) et par des tests d'architecture (ArchUnit) : ni horloge, ni aléa, ni threads, ni E/S, ni flottants.",
              "Les identifiants d'ordre sont attribués par le moteur, par instrument. Chaque commande reçoit un numéro de séquence sans trou et un horodatage UTC à la microseconde, pris à l'entrée et journalisé. C'est ce qui rend le rejeu exact.",
              "Le prototype C++ prend chaque ordre dans un pool préalloué : un ordre ne coûte aucun malloc. Le chemin critique n'est pas pour autant sans allocation : la table d'identifiants et chaque nouveau niveau de prix allouent un nœud, et un appariement renvoie ses transactions dans un vecteur. Son benchmark utilise une graine fixe, pour pouvoir refaire exactement une exécution.",
            ],
          },
        ],
      },
      {
        id: "approach",
        blocks: [
          { t: "h", text: "Le cœur de la plateforme, en Java" },
          { t: "figure", id: "order-path" },
          {
            t: "p",
            text: "Chaque commande est ajoutée au journal de l'instrument (trames protégées par CRC, écrites sur disque avant que la commande soit acquittée ; les commandes qui attendent ensemble partagent une seule écriture forcée, ce qu'on appelle le group commit) puis traitée par le thread écrivain unique. L'appariement renvoie des événements. Les rapports d'exécution, les données de marché et la copie de contrôle (drop copy) sont construits à partir de ces événements, et le même journal sert à la reprise après crash, à l'audit et au rejeu.",
          },
          {
            t: "p",
            text: "Interfaces : entrée d'ordres FIX 4.4 avec une drop copy pour les systèmes de risque, une API REST décrite en OpenAPI, un flux de données de marché de niveau 2 en WebSocket et un flux binaire séquencé avec retransmission. Les membres, les limites pré-négociation et un coupe-circuit (kill switch) sont placés devant les carnets, et une réplique de secours reçoit chaque commande de façon synchrone, avec une bascule manuelle et du fencing : un primaire déchu ne peut plus rien acquitter.",
          },
          {
            t: "p",
            text: "Mesurer avant d'optimiser. La première version rangeait chaque niveau de prix dans un tableau : une annulation parcourait le niveau. JMH a montré le coût croître avec le niveau, jusqu'à 2 015 ns à 10 000 ordres ; une file chaînée l'a ramené à 150 ns.",
          },
          { t: "h", text: "Le prototype, en C++" },
          {
            t: "p",
            text: "Demandes et offres sont deux arbres de prix `std::map`, donc le meilleur prix est à `begin()`. Chaque niveau de prix est une liste doublement chaînée intrusive d'ordres, dans l'ordre d'arrivée, et chaque ordre est pris dans un bloc de pool préalloué : ajouter ou retirer un ordre revient à quelques écritures de pointeurs. Une table de hachage de l'identifiant vers l'ordre donne une annulation en O(1).",
          },
          { t: "figure", id: "lob-structure" },
          {
            t: "table",
            head: ["Opération", "Coût"],
            rows: [
              ["Ajout, sans appariement", "O(log n)"],
              ["Ajout, exécuté au meilleur niveau", "O(1)"],
              ["Ajout, balayage de K niveaux", "O(K + log n)"],
              ["Annulation", "O(1) en moyenne (table de hachage)"],
              ["Meilleure demande ou meilleure offre", "O(1)"],
            ],
            note: "n est le nombre de niveaux de prix actifs.",
          },
        ],
      },
      {
        id: "result",
        blocks: [
          { t: "h", text: "Justesse : le moteur Java" },
          {
            t: "table",
            head: ["Ce qui est vérifié", "Comment"],
            rows: [
              ["Le carnet n'est jamais croisé, la quantité est conservée, identifiants et séquences sans trou, rejeu déterministe", "Tests de propriétés (jqwik)"],
              ["Des flux de commandes aléatoires donnent exactement les événements d'une implémentation de référence volontairement simple", "jqwik avec un oracle naïf"],
              ["Aucune commande acquittée n'est perdue après un crash, et l'état récupéré égale un rejeu complet", "Une seconde JVM tuée avec SIGKILL"],
              ["Quel que soit l'octet où l'on tronque l'un ou l'autre journal, la reprise restitue exactement les commandes complètes", "jqwik sur le journal"],
              ["Un membre FIX peut se connecter, passer des ordres, annuler, interroger un statut et recevoir chaque code de rejet, et la retransmission des messages (resend) fonctionne après une déconnexion", "Initiateurs QuickFIX/J sur socket"],
              ["Un consommateur qui perd un paquet UDP sur cinq reconstruit chaque carnet par la seule retransmission", "Vrais sockets UDP et TCP"],
              ["Le cœur d'appariement n'utilise que le JDK", "ArchUnit"],
              ["Au moins 90 % de couverture de lignes et de branches", "JaCoCo, imposé par `./mvnw verify` en CI"],
            ],
          },
          {
            t: "p",
            text: "La CI est au vert sur main. En plus de `./mvnw verify`, un job de tests de mutation (PIT) fait échouer le build si le score d'un module du moteur passe sous 80 %.",
          },
          { t: "h", text: "Vitesse : le moteur Java" },
          {
            t: "table",
            head: ["Chemin, un instrument", "Commandes/s", "p50 / p99"],
            rows: [
              ["Appariement seul", "2 200 000", "191 ns / 1,8 µs"],
              ["Avec le journal, mis en tampon par l'OS", "500 000", "1,5 µs / 4,4 µs"],
              ["Chaque commande forcée sur disque (un thread, en processus)", "5 900", "160 µs / 322 µs"],
              ["Group commit, 64 clients en attente", "63 797", "933 µs / 2,1 ms"],
            ],
            note: "Source : docs/performance.md du dépôt. Un Xeon cloud partagé à 4 vCPU, OpenJDK 21, sans épinglage. Boucles fermées : temps de service, pas latence sous un débit d'arrivée donné. Les barres d'erreur de JMH vont de 10 à 40 % : ce sont des ordres de grandeur.",
          },
          {
            t: "p",
            text: "Ce qu'ils disent : l'appariement n'est pas le goulot, la durabilité l'est. Forcer chaque commande sur disque plafonne un instrument vers 6 000 commandes par seconde, quelle que soit la charge. Le group commit, désormais par défaut, lève ce plafond sous charge : environ 11 fois le débit à 64 clients, chaque commande acquittée restant sur disque.",
          },
          {
            t: "p",
            text: "De bout en bout, un client en boucle ouverte qui compte chaque blocage (sans omission coordonnée) fait passer environ 12 000 requêtes FIX par seconde avec un p99 sous 0,1 s, contre environ 3 000 en REST, client et marché partageant les mêmes 4 vCPU. Au-delà, la latence grimpe (p99 vers 0,5 s à 16 000 par seconde) ; à 20 000 la file de l'instrument est pleine et les nouveaux ordres sont refusés aussitôt avec `OVERLOADED` au lieu de laisser la latence croître sans limite.",
          },
          {
            t: "p",
            text: "Tous les chiffres ci-dessous sont ceux du prototype C++ et ne disent rien du code Java.",
          },
          { t: "h", text: "Vitesse : le prototype C++" },
          {
            t: "p",
            text: "Trois séries de chiffres issues du programme de benchmark du prototype (`bench/benchmark.cpp`). La première est celle que son README a d'abord publiée. Les deux autres sont les miennes, obtenues avec le script indiqué à la section Reproduire, sur un HP ProBook 450 G7.",
          },
          { t: "figure", id: "lob-results" },
          { t: "h", text: "Comment lire ces chiffres" },
          {
            t: "p",
            text: "Le benchmark mélange 60 % d'ajouts, 25 % d'annulations et 15 % d'ordres agressifs autour d'un prix milieu (mid), avec la graine 42. Il chronomètre chaque opération avec deux lectures de `std::chrono::high_resolution_clock`. Sur ce portable, cette paire coûte environ 15 ns, mesurés avec une zone chronométrée vide, et n'est pas soustraite.",
          },
          {
            t: "p",
            text: "La zone chronométrée contient aussi les tirages aléatoires de prix et de quantité et la tenue de la liste des identifiants à annuler : chaque chiffre est donc une borne supérieure du temps propre au moteur. Le tirage qui choisit l'action est hors de la zone chronométrée mais dans l'horloge du débit, ce qui explique que le débit soit un peu inférieur à l'inverse de la latence moyenne.",
          },
          {
            t: "p",
            text: "Les limites de ce benchmark. L'horloge est `high_resolution_clock`, qui sous libstdc++ est l'horloge système et n'est pas monotone : `steady_clock` serait le bon outil. Les prix sont tirés sur la même plage de 1 000 ticks des deux côtés, donc beaucoup d'ajouts croisent et s'exécutent aussitôt, et la liste des annulations garde les identifiants d'ordres déjà exécutés, donc certaines annulations sont des recherches qui échouent : la répartition 60/25/15 décrit le tirage, pas le travail effectué. Enfin, il mesure le temps de service d'une opération après l'autre, pas la latence sous un débit d'arrivée donné.",
          },
          { t: "h", text: "Pourquoi 5 et 50 millions d'opérations diffèrent" },
          {
            t: "p",
            text: "Le README annonçait 5 millions d'opérations après un échauffement, mais jusqu'en novembre 2026 le benchmark committé exécutait 50 millions d'opérations, avec l'appel d'échauffement en commentaire. Même moteur, médiane différente : 149 ns à 5 millions d'opérations, 229 ns à 50 millions. Le benchmark exécute désormais la méthode que décrit le README.",
          },
          {
            t: "p",
            text: "La liste des annulations grandit d'environ 0,35 identifiant par opération (60 % d'ajouts moins 25 % d'annulations) : les dernières opérations touchent donc beaucoup plus de mémoire. Je n'ai pas profilé le comportement du cache. C'est mon explication, pas une mesure.",
          },
          { t: "figure", id: "lob-histogram" },
          {
            t: "p",
            text: "La moitié des opérations se terminent en moins de 150 ns et 99 % en moins de 460 ns. Les 0,1 % les plus lentes prennent 900 ns ou plus, jusqu'à un maximum d'environ 1,6 ms.",
          },
          { t: "h", text: "Le pic de 70 ms est un rehash de table de hachage" },
          {
            t: "p",
            text: "Dans l'exécution à 50 millions, la latence maximale va de 68 à 73 ms : 68 ms dans les deux exécutions tracées pour l'expérience ci-dessous, 72 à 73 ms dans les trois exécutions du tableau de résultats. Dans les deux exécutions tracées, elle survient à la même opération, la numéro 26 749 413. Avec une graine fixe, c'est un événement déterministe. À ce moment, la liste du benchmark contient environ 9,4 millions d'identifiants, et le `std::unordered_map` du moteur (identifiant vers ordre) n'est pas pré-dimensionné : un rehash est le suspect évident.",
          },
          {
            t: "p",
            text: "Je l'ai testé sur une copie de travail. Construire la table avec 30 millions de buckets d'emblée ramène le maximum entre 1,1 et 1,4 ms et fait passer le débit de 3,25 à 4,25 millions d'opérations par seconde. Le moteur n'est pas modifié. Le prix à payer est la mémoire : le tableau de buckets représente à lui seul environ 240 Mo.",
          },
          { t: "figure", id: "id-map-probe" },
          { t: "h", text: "Questions ouvertes" },
          {
            t: "p",
            text: "Le README n'a pas noté quelle machine avait produit ses premiers chiffres : je ne peux donc pas savoir si l'écart entre son P99.9 de 5,5 µs et mes 0,9 µs vient du matériel, de la charge ou d'une autre version du code. Mes exécutions ont eu lieu sur un portable avec le gouverneur powersave, sans épinglage de cœur, avec une charge moyenne d'environ 1,2 due à des processus d'arrière-plan. Lancez le script sur votre machine : ces chiffres sont faits pour être vérifiés.",
          },
        ],
      },
      {
        id: "reproduce",
        blocks: [
          { t: "p", text: "Le moteur Java :" },
          {
            t: "code",
            text: "git clone https://github.com/Ahmed-Berrada/Order_Book\ncd Order_Book\n./mvnw verify                          # build, tests et seuils de qualité\n# tests de mutation, lent\n./mvnw -pl engine-core,engine-journal,engine-service,market-data -am -Pmutation verify\n# REST sur :8080, FIX sur :9878\n./mvnw -pl api -am install -DskipTests\n./mvnw -pl api spring-boot:run",
          },
          {
            t: "code",
            text: "curl -s -X POST localhost:8080/api/v1/instruments/AAPL/orders \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"side\":\"SELL\",\"type\":\"LIMIT\",\"price\":\"185.30\",\"quantity\":10}'",
          },
          { t: "p", text: "Le prototype C++ :" },
          {
            t: "code",
            text: "git clone https://github.com/Ahmed-Berrada/lob-engine\ncd lob-engine\ncmake -S . -B build -DCMAKE_BUILD_TYPE=Release\ncmake --build build -j\n./build/tests    # tests unitaires\n./build/bench    # 5 M d'opérations après 100 K d'échauffement",
          },
          {
            t: "p",
            text: "Pour noter la machine, le compilateur et chaque exécution dans un fichier JSON, utilisez [scripts/bench-lob-engine.sh](https://github.com/Ahmed-Berrada/ahmedberrada.com/blob/main/scripts/bench-lob-engine.sh) du dépôt de ce site. Il travaille sur une copie et ne touche pas à lob-engine :",
          },
          { t: "code", text: "RUNS=8 scripts/bench-lob-engine.sh              # tel qu'il est dans le dépôt\nMETHOD=50m RUNS=3 scripts/bench-lob-engine.sh   # l'ancienne version à 50 M" },
          { t: "p", text: "Les builds Release utilisent `-O3 -march=native` : les résultats dépendent du processeur." },
        ],
      },
      {
        id: "next",
        blocks: [
          {
            t: "list",
            items: [
              "Terminer les phases 5 à 9 : le reste du risque pré-négociation, les preuves réglementaires (alertes de surveillance), la sécurité et l'exploitation.",
              "Relancer les benchmarks sur une machine aux cœurs stables et épinglés, puis comparer les ramasse-miettes (G1, ZGC, Shenandoah) sous le test de charge de bout en bout.",
              "Reprendre la leçon du prototype : prédimensionner la table d'identifiants du moteur Java, et mesurer le coût en mémoire face au gain de latence.",
            ],
          },
        ],
      },
    ],
  },

  {
    slug: "cbtc-validation",
    title: "Outillage de test d'un logiciel radio CBTC 5G chez Siemens Mobility",
    plain: "Les outils qui testent le logiciel radio critique de la signalisation CBTC du métro de New York (ligne Crosstown) : simulateur, scénarios et banc de test.",
    stack: "Python, pytest, Robot Framework, GitLab CI/CD, QEMU/KVM, network namespaces Linux",
    status: "Siemens Mobility, depuis septembre 2025. Livré pour la version 4.2 du CRG. Outillage interne : aucun code ni détail de protocole n'est publié ici.",
    repos: [],
    updated: "2026-11-27",
    sections: [
      {
        id: "problem",
        blocks: [
          {
            t: "p",
            text: "La passerelle radio que fournit Siemens Mobility, le CRG, échange des messages avec des équipements à bord du train et le long de la voie. Sans ces équipements, il ne peut pas être testé. À mon arrivée, rien n'existait : ni banc de test, ni outil, ni produit sur lequel s'appuyer.",
          },
          {
            t: "p",
            text: "Pour être précis sur ma part : je n'écris pas le logiciel critique. J'ai conçu et développé le simulateur, le CRG Message Generator, et je suis responsable du banc de test ; l'environnement d'exécution autour a été construit avec l'équipe.",
          },
        ],
      },
      {
        id: "constraints",
        blocks: [
          {
            t: "list",
            items: [
              "Logiciel de sécurité, développé selon la norme CENELEC EN 50128 (remplacée depuis par l'EN 50716).",
              "Scrum, en anglais, avec les équipes radio, logiciel embarqué et test en France et en Inde.",
              "Les messages doivent être exacts à l'octet près : trame UDP et somme de contrôle CRC-32/MPEG-2.",
              "Des personnes qui ne programment pas doivent pouvoir écrire et exécuter des scénarios.",
            ],
          },
        ],
      },
      {
        id: "approach",
        blocks: [
          { t: "figure", id: "cbtc-bench" },
          {
            t: "list",
            items: [
              "Le CRG Message Generator, en Python. Il simule les équipements de bord et de sol (CC, ZC, WRG) et génère des messages radio exacts à l'octet près à partir d'une configuration YAML/XML. Une suite pytest vérifie sa conformité et produit des rapports JUnit-XML.",
              "Une bibliothèque Robot Framework de mots-clés métier : un scénario se lit comme l'exigence qu'il vérifie.",
              "L'environnement d'exécution, construit avec l'équipe : GitLab CI/CD et runners, le CRG virtualisé avec QEMU/KVM dans des network namespaces Linux, et archivage automatique des rapports et des logs. Je suis responsable du banc de test.",
            ],
          },
        ],
      },
      {
        id: "result",
        blocks: [
          {
            t: "table",
            head: ["Mesure", "Valeur"],
            rows: [
              ["Types de messages pris en charge", "200+"],
              ["Scénarios", "300+"],
              ["Utilisateurs", "9 personnes, dans l'équipe de validation à Châtillon et l'équipe logicielle à Pune : 5 développeurs et 4 non-développeurs formés, qui écrivent et exécutent leurs propres scénarios"],
              ["Livré pour", "la version 4.2 du CRG"],
            ],
          },
          {
            t: "p",
            text: "Je ne peux pas publier de vraies trames ni de code. La scène radio ci-dessous utilise un format de trame illustratif et un vrai CRC-32/MPEG-2, vérifié sur la valeur de test standard `0x0376E6E7`. Écrivez votre propre charge utile et regardez la somme de contrôle suivre.",
          },
          { t: "figure", id: "radio-link" },
        ],
      },
      {
        id: "reproduce",
        blocks: [
          { t: "p", text: "L'outillage est interne : le projet lui-même ne peut pas être reproduit hors de Siemens. La somme de contrôle, si :" },
          {
            t: "code",
            text: "def crc32_mpeg2(data: bytes) -> int:\n    crc = 0xFFFFFFFF\n    for b in data:\n        crc ^= b << 24\n        for _ in range(8):\n            if crc & 0x80000000:\n                crc = ((crc << 1) ^ 0x04C11DB7) & 0xFFFFFFFF\n            else:\n                crc = (crc << 1) & 0xFFFFFFFF\n    return crc\n\nassert crc32_mpeg2(b\"123456789\") == 0x0376E6E7",
          },
        ],
      },
      {
        id: "next",
        blocks: [
          {
            t: "p",
            text: "Je reste responsable du banc de test jusqu'à la fin de l'alternance, en août 2027. À partir de septembre 2027, je cherche un CDI : logiciel critique ou embarqué, outillage de test et de validation, ou systèmes où la performance compte.",
          },
        ],
      },
    ],
  },
  {
    slug: "volarena",
    title: "VolArena : l'IA prévoit-elle la volatilité mieux que l'économétrie ?",
    plain: "Un benchmark en direct et pré-enregistré : cinq modèles IA de séries temporelles contre l'économétrie sur la volatilité crypto, chaque prévision horodatée.",
    stack: "Python 3.12, uv, GitHub Actions, horodatage RFC 3161, Chronos-2, TimesFM 2.5, TiRex, Moirai 2, TTM",
    status: "En direct depuis le 29 novembre 2026. Résultats de backtest v1 figés. Premier regard confirmatoire le 27 février 2027. Article en brouillon.",
    repos: [
      { label: "VolArena sur GitHub", href: "https://github.com/Ahmed-Berrada/volarena" },
      { label: "Classement en direct", href: "https://ahmed-berrada.github.io/volarena/" },
      { label: "Résultats v1", href: "https://github.com/Ahmed-Berrada/volarena/blob/ba580c7/docs/results-v1.md" },
    ],
    updated: "2026-12-03",
    sections: [
      {
        id: "problem",
        blocks: [
          {
            t: "p",
            text: "Les modèles de fondation pour séries temporelles, comme Chronos-2 d'Amazon ou TimesFM de Google, prévoient des séries sur lesquelles ils n'ont jamais été entraînés. Des articles rapportent qu'ils battent les modèles classiques. En finance, trois raccourcis rendent une telle victoire facile à fabriquer : une référence faible, un échantillon qui commence ou s'arrête sur un événement extrême, et une période de test que le modèle a pu voir à l'entraînement.",
          },
          {
            t: "p",
            text: "VolArena demande si la victoire survit sans eux, sur une cible bien étudiée : la volatilité réalisée du Bitcoin, de l'Ether et de Solana, à une heure, un jour et une semaine. C'est un audit méthodologique, pas un produit de trading.",
          },
        ],
      },
      {
        id: "constraints",
        blocks: [
          {
            t: "list",
            items: [
              "Des références bien spécifiées : un log-HAR avec des termes d'heure de la journée à une heure, un log-HAR à un jour et une semaine, à côté de variantes GARCH et de modèles naïfs. Quatorze modèles en tout, chaque révision épinglée.",
              "La prévision d'une fenêtre utilise les données jusqu'à une heure avant et est émise au moins 15 minutes avant son ouverture. Elle ne compte que si un horodatage d'une autorité extérieure (RFC 3161) prouve qu'elle existait avant l'ouverture ; sinon elle est marquée non prouvée et exclue des tests.",
              "Échantillons, hypothèses, tests et tailles d'échantillon sont pré-enregistrés. Tout changement ultérieur est un amendement daté dans le dépôt.",
              "Une seule perte pour la volatilité, QLIKE : une des pertes dont le classement en espérance résiste à un proxy de volatilité réalisée bruité mais sans biais (Patton, 2011).",
              "Pas de serveur : GitHub Actions fait tout tourner, et l'état vit sur une branche du dépôt.",
            ],
          },
        ],
      },
      {
        id: "approach",
        blocks: [
          { t: "h", text: "La boucle en direct" },
          {
            t: "p",
            text: "Trois fois par heure, un workflow met à jour les statistiques horaires à partir des barres d'une minute de Binance, demande à chaque modèle les fenêtres qui arrivent, chaîne le lot dans un registre de hachage en ajout seul, obtient deux jetons d'horodatage (FreeTSA et DigiCert), note les fenêtres fermées et publie le classement. Une tâche quotidienne vérifie la chaîne, l'historique et les preuves.",
          },
          { t: "h", text: "Comment il conclura" },
          {
            t: "p",
            text: "Le test confirmatoire porte sur l'horizon d'une heure : une étude de puissance montre qu'à un jour, détecter une différence de 10 % prendrait environ 17 à 34 ans. Les regards ont lieu chaque mois à partir du jour 90, le 27 février 2027, avec une dépense d'alpha de type O'Brien-Fleming (Lan-DeMets), qui maintient le taux global de faux positifs malgré les regards répétés. Des tests d'équivalence (TOST) et la correction de Holm couvrent les autres hypothèses.",
          },
          { t: "h", text: "Avant le test en direct" },
          {
            t: "p",
            text: "Le même code, figé, rejoué sur 2021 à 2026 et coupé à la date de sortie de chaque modèle de fondation : seules les fenêtres postérieures sont exemptes de contamination par l'entraînement, les autres sont présentées comme descriptives.",
          },
        ],
      },
      {
        id: "result",
        blocks: [
          { t: "figure", id: "vol-ratios" },
          {
            t: "p",
            text: "À une heure, sur le Bitcoin et Solana, les quatre modèles de fondation probabilistes ont une perte moyenne plus basse que la référence saisonnière : des ratios de 0,76 à 0,92, et une perte plus basse dans 56 à 60 % des heures. Sur l'Ether, seul Chronos-2 y parvient. TTM, qui donne une prévision ponctuelle plutôt qu'une distribution, perd la plupart des heures. À un jour ils sont aussi sous 1, mais un an de données journalières ne permet pas de distinguer cela du bruit. À une semaine, aucun modèle de fondation n'a une perte moyenne plus basse que la référence.",
          },
          { t: "h", text: "Trois façons de fabriquer une victoire" },
          {
            t: "list",
            items: [
              "Retirer la saisonnalité de la référence. Sans termes d'heure de la journée, la perte à une heure du log-HAR augmente de 10 à 20 %, et en backtest chaque modèle de fondation bat cette référence affaiblie sur chaque actif.",
              "Choisir la date de départ. Une seule heure, le krach du 10 octobre 2025 à 21:00 UTC, fait passer le ratio de TimesFM 2.5 sur le Bitcoin de 0,84 à 1,22. Des échantillons qui commencent avant ou après classent les modèles dans des ordres opposés.",
              "Se fier à un backtest qui recouvre l'entraînement. Une double différence entre périodes de backtest et périodes propres ne peut pas isoler la contamination : son placebo échoue sur 7 des 15 séries journalières.",
            ],
          },
          {
            t: "p",
            text: "La volatilité implicite de Deribit perd sur QLIKE, comme le laisse attendre une prime de risque de volatilité, mais apporte de l'information à la référence à un jour.",
          },
          {
            t: "p",
            text: "Ces chiffres sont descriptifs. Limites déclarées : une seule plateforme, trois actifs très corrélés. C'est le test en direct qui tranchera.",
          },
        ],
      },
      {
        id: "reproduce",
        blocks: [
          {
            t: "code",
            text: "git clone https://github.com/Ahmed-Berrada/volarena\ncd volarena\nuv sync --group tsfm      # baselines, Chronos-2, TimesFM 2.5, TiRex (CPU)\nuv run pytest -q\n# the live state is on the orphan branch `live`\ngit fetch origin live && git worktree add state live\nexport VOLARENA_ROOT=state\nuv run volarena verify          # hash chain, batches, schema, source\nuv run volarena verify-tsa      # RFC 3161 proofs of the last 48 h",
          },
          {
            t: "p",
            text: "Les tableaux du backtest, leur commit de code et le registre des décisions sont dans les [résultats v1](https://github.com/Ahmed-Berrada/volarena/blob/ba580c7/docs/results-v1.md) ; `bash scripts/make_results_v1.sh` les régénère.",
          },
        ],
      },
      {
        id: "next",
        blocks: [
          {
            t: "list",
            items: [
              "Premier regard confirmatoire le 27 février 2027, puis chaque mois.",
              "Un Chronos-2 affiné, avec une recette LoRA figée à l'avance, entre une fois son entraînement GPU publié.",
              "Terminer l'article, aujourd'hui en brouillon, avec le résultat en direct.",
            ],
          },
        ],
      },
    ],
  },
];
