# ZeroThreat

Plateforme de scan de vulnérabilités. Elle lance **Nmap**, **SQLMap** et **Nikto** sur une cible, puis rapproche les services trouvés des **CVE** de la base [NVD](https://nvd.nist.gov).

> **Usage autorisé uniquement.** Ne scannez que vos propres systèmes, ou ceux pour lesquels vous avez une autorisation écrite. Scanner sans autorisation est illégal.

## Ce que fait ZeroThreat

- **Scan réseau** : les 100 ports TCP les plus courants, avec services et versions.
- **Injections SQL** : test des paramètres de l'URL indiquée.
- **Failles web** : fichiers sensibles, en-têtes manquants, configurations par défaut.
- **CVE** : les 20 plus graves par service, avec score CVSS.
- **Rapport** : gravité, scores, carte des ports et résultats détaillés.
- **Comptes** : mot de passe, Google ou GitHub. Chacun ne voit que ses propres scans.
- **Profil** : photo, nom affiché, mot de passe, comptes liés.

## Technologies

| Partie | Outils |
|---|---|
| Backend | Java 17, Spring Boot 3.2, Spring Security (JWT, OAuth2), Flyway |
| Frontend | React 18 (Create React App) |
| Scanner | Python 3.9+, Nmap, SQLMap, Nikto |
| Base de données | PostgreSQL 15 ou plus |

## Lancer le projet en local

### 1. Installer les prérequis

Java 17+, Maven, Node.js 18+, Python 3.9+, PostgreSQL 15+, Nmap, SQLMap et Nikto.

**macOS** (avec [Homebrew](https://brew.sh)) :

```bash
brew install openjdk@17 maven node python postgresql@16 nmap sqlmap nikto
```

```bash
brew services start postgresql@16
```

**Ubuntu / Debian** :

```bash
sudo apt install openjdk-17-jdk maven nodejs npm python3 python3-venv postgresql nmap sqlmap nikto
```

### 2. Cloner le dépôt

```bash
git clone https://github.com/naaazim/ZeroThreat.git
```

```bash
cd ZeroThreat
```

### 3. Créer la base de données

Ouvrez PostgreSQL (`psql postgres` sur macOS, `sudo -u postgres psql` sur Linux), puis :

```sql
CREATE USER <YOUR_DATABASE_USER> WITH PASSWORD '<YOUR_DATABASE_PASSWORD>';
CREATE DATABASE zerothreat OWNER <YOUR_DATABASE_USER>;
```

Les tables sont créées automatiquement au premier démarrage du backend (Flyway).

### 4. Configurer le backend

```bash
cp backend/config/application.properties.example backend/config/application.properties
```

Ouvrez `backend/config/application.properties` et remplacez :

| À remplacer | Par | Obligatoire |
|---|---|---|
| `<YOUR_DATABASE_USER>` | L'utilisateur créé à l'étape 3 | Oui |
| `<YOUR_DATABASE_PASSWORD>` | Son mot de passe | Oui |
| `<YOUR_JWT_SECRET>` | Le résultat de `openssl rand -hex 48` | Oui |
| `nvd.api.key` | Une [clé NVD](https://nvd.nist.gov/developers/request-an-api-key) | Non |
| `oauth.google.client-id` | `<YOUR_GOOGLE_ID>` | Non |
| `oauth.google.client-secret` | `<YOUR_GOOGLE_SECRET>` | Non |
| `oauth.github.client-id` | `<YOUR_GITHUB_ID>` | Non |
| `oauth.github.client-secret` | `<YOUR_GITHUB_SECRET>` | Non |

Ce fichier est ignoré par Git. **Ne publiez jamais ces valeurs.**

### 5. Installer les dépendances du scanner

```bash
python3 -m venv scanner/.venv
```

```bash
source scanner/.venv/bin/activate
```

```bash
pip install -r scanner/requirements.txt
```

Gardez cet environnement activé dans le terminal du backend : c'est lui qui lance le scanner avec `python3`.

### 6. Lancer le backend

Depuis la racine du projet, dans le même terminal :

```bash
cd backend && mvn spring-boot:run
```

L'API répond sur http://localhost:8080. Sans connexion, http://localhost:8080/api/scans doit renvoyer une erreur 401.

### 7. Lancer le frontend

Dans un second terminal, depuis la racine du projet :

```bash
cd frontend && npm ci --legacy-peer-deps
```

```bash
npm start
```

Ouvrez **http://localhost:3000**, créez un compte et lancez un scan.

## Connexion avec Google et GitHub (facultatif)

Sans clés, les boutons indiquent simplement que la connexion n'est pas configurée.

**Google** : dans la [console Google Cloud](https://console.cloud.google.com/apis/credentials), créez un ID client OAuth de type « Application Web », avec cette URI de redirection :

```text
http://localhost:8080/login/oauth2/code/google
```

Si l'application est en mode test, ajoutez votre adresse aux utilisateurs de test.

**GitHub** : dans [Developer settings](https://github.com/settings/developers), créez une OAuth App avec `http://localhost:3000` comme page d'accueil et cette adresse de retour :

```text
http://localhost:8080/login/oauth2/code/github
```

Reportez les identifiants dans `backend/config/application.properties`, puis relancez le backend.

Si un compte existe déjà avec le même email, ZeroThreat demande son mot de passe une fois avant de lier les deux.

## Lancer le scanner à la main

```bash
cp scanner/.env.example scanner/.env
```

Remplacez `<YOUR_SESSION_TOKEN>` par le jeton de votre session, visible dans la console du navigateur avec `localStorage.getItem('token')`. Il expire au bout de 24 h.

```bash
cd scanner && python3 scanner.py <TARGET_IP> --url "http://<TARGET_HOST>/page?id=1"
```

Avec `--no-api`, rien n'est envoyé au backend.

## Tests

```bash
cd backend && mvn test
```

```bash
cd scanner && python3 -m unittest test_sqlmap_parser test_nikto_report
```

## En cas de problème

| Symptôme | Cause probable |
|---|---|
| Le backend s'arrête avec `Could not resolve placeholder` | `backend/config/application.properties` manque, ou le backend n'est pas lancé depuis `backend/` |
| `password authentication failed` | Utilisateur ou mot de passe PostgreSQL incorrect |
| `npm ci` échoue sur `yaml` | Ajoutez `--legacy-peer-deps` |
| Un scan ne donne aucun résultat | Le journal du backend (lignes `[Scanner]`) indique l'outil manquant |
| 0 CVE alors que des ports sont ouverts | Nmap n'a pas trouvé la version exacte du service, ou la NVD n'a pas répondu |
| `redirect_uri_mismatch` | L'adresse de retour doit être identique au caractère près |

## Limites connues

- Une panne de la NVD donne 0 CVE dans le rapport ; l'erreur n'apparaît que dans le journal.
- Les connexions externes en cours sont gardées en mémoire : prévu pour une seule instance du backend.
- Les adresses email ne sont pas vérifiées à l'inscription.
- Ce guide couvre un usage local. Une mise en ligne demande au minimum HTTPS et de nouvelles adresses de retour OAuth.

## Organisation

```text
backend/    API Spring Boot, migrations dans src/main/resources/db/migration
frontend/   Interface React
scanner/    Scanner Python
```

Le dossier `src/` et le `pom.xml` à la racine sont une ancienne version du backend, qui n'est plus utilisée.

## Auteur

**Abderahmane Nazim HAMIA**
