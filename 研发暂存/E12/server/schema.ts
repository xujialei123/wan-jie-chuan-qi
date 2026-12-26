// SQL migrations are applied atomically in index order; never edit a migration after release.
export const migrations=[`
CREATE TABLE accounts(id INTEGER PRIMARY KEY, created INTEGER NOT NULL);
CREATE TABLE devices(key TEXT PRIMARY KEY, aid INTEGER NOT NULL REFERENCES accounts, last_seen INTEGER NOT NULL);
CREATE INDEX account_devices ON devices(aid);
CREATE TABLE heroes(
 id INTEGER PRIMARY KEY, aid INTEGER NOT NULL REFERENCES accounts,
 name TEXT NOT NULL, norm TEXT NOT NULL UNIQUE,
 job INTEGER NOT NULL CHECK(job BETWEEN 0 AND 3), xp INTEGER NOT NULL DEFAULT 0 CHECK(xp>=0),
 gold INTEGER NOT NULL DEFAULT 0 CHECK(gold>=0), rank INTEGER NOT NULL DEFAULT 0 CHECK(rank BETWEEN 0 AND 8),
 stretch INTEGER NOT NULL DEFAULT 0 CHECK(stretch BETWEEN 0 AND 5),
 prefs TEXT NOT NULL DEFAULT '{}', counts TEXT NOT NULL DEFAULT '{}', skills TEXT NOT NULL DEFAULT '[0,0,0]',
 focus INTEGER NOT NULL DEFAULT 0, locked TEXT NOT NULL DEFAULT '[]',
 revision INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
);
CREATE INDEX hero_account ON heroes(aid);
CREATE TABLE items(
 owner INTEGER NOT NULL REFERENCES heroes,
 area TEXT NOT NULL CHECK(area IN ('bag','bank','mail','wear')),
 sku TEXT NOT NULL, qty INTEGER NOT NULL CHECK(qty>0 AND qty<=999999),
 PRIMARY KEY(owner,area,sku)
);
CREATE TABLE journal(
 id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES heroes, op TEXT NOT NULL,
 label TEXT NOT NULL, delta INTEGER NOT NULL, info TEXT NOT NULL, created INTEGER NOT NULL,
 UNIQUE(owner,op)
);
CREATE INDEX hero_journal ON journal(owner,id DESC);
CREATE TABLE pending(
 uid TEXT PRIMARY KEY, room TEXT NOT NULL, owner INTEGER NOT NULL REFERENCES heroes,
 sku TEXT NOT NULL,qty INTEGER NOT NULL CHECK(qty>0), x REAL NOT NULL, y REAL NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX pending_room ON pending(room,owner);
CREATE TABLE listings(
 id INTEGER PRIMARY KEY, seller INTEGER NOT NULL REFERENCES heroes, sku TEXT NOT NULL, qty INTEGER NOT NULL CHECK(qty>0),
 total INTEGER NOT NULL CHECK(total>0), created INTEGER NOT NULL, expires INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('on','sold','back')), buyer INTEGER REFERENCES heroes
);
CREATE INDEX active_stalls ON listings(status,expires);
CREATE TABLE swaps(id TEXT PRIMARY KEY, a INTEGER NOT NULL REFERENCES heroes, b INTEGER NOT NULL REFERENCES heroes,
 details TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE contacts(owner INTEGER NOT NULL REFERENCES heroes, other INTEGER NOT NULL REFERENCES heroes,
 type TEXT NOT NULL CHECK(type IN ('friend','block','request')), PRIMARY KEY(owner,other), CHECK(owner<>other));
CREATE TABLE guilds(id INTEGER PRIMARY KEY,name TEXT NOT NULL,norm TEXT NOT NULL UNIQUE,
 chief INTEGER NOT NULL REFERENCES heroes,score INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
CREATE TABLE members(hero INTEGER PRIMARY KEY REFERENCES heroes, guild INTEGER NOT NULL REFERENCES guilds ON DELETE CASCADE,
 merit INTEGER NOT NULL DEFAULT 0, joined INTEGER NOT NULL);
CREATE INDEX guild_roster ON members(guild);
CREATE TABLE records(
 room TEXT NOT NULL,owner INTEGER NOT NULL REFERENCES heroes,zone INTEGER NOT NULL,difficulty INTEGER NOT NULL,
 party_size INTEGER NOT NULL, elapsed INTEGER NOT NULL, win INTEGER NOT NULL, report TEXT NOT NULL, created INTEGER NOT NULL,
 PRIMARY KEY(room,owner)
);
CREATE INDEX records_by_hero ON records(owner,created DESC);
CREATE INDEX records_leaders ON records(win,zone,difficulty,party_size,elapsed);
`,`
CREATE TABLE fates(
 event TEXT NOT NULL, scope INTEGER NOT NULL, owner INTEGER NOT NULL REFERENCES heroes,
 choice INTEGER NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(event,scope)
);
CREATE INDEX hero_fates ON fates(owner);
CREATE TABLE conflicts(
 id TEXT PRIMARY KEY,mode TEXT NOT NULL, red TEXT NOT NULL, blue TEXT NOT NULL,
 red_score INTEGER NOT NULL,blue_score INTEGER NOT NULL,elapsed INTEGER NOT NULL,created INTEGER NOT NULL
);
`, `
CREATE TABLE respawns(zone INTEGER NOT NULL,nest INTEGER NOT NULL,deadline INTEGER NOT NULL, PRIMARY KEY(zone,nest));
`, `
CREATE TABLE conflict_members(
 id TEXT NOT NULL REFERENCES conflicts, owner INTEGER NOT NULL REFERENCES heroes,
 side INTEGER NOT NULL CHECK(side IN (1,2)), result TEXT NOT NULL CHECK(result IN ('win','lose','draw')),
 reason TEXT NOT NULL, details TEXT NOT NULL, PRIMARY KEY(id,owner)
);
CREATE INDEX arena_hero ON conflict_members(owner);
`, `
CREATE TABLE field_kills(
 id TEXT PRIMARY KEY, winner INTEGER NOT NULL REFERENCES heroes,
 fallen INTEGER NOT NULL REFERENCES heroes, land TEXT NOT NULL, crime INTEGER NOT NULL,
 rate INTEGER NOT NULL, sku TEXT NOT NULL, origin TEXT NOT NULL, reason TEXT NOT NULL,
 created INTEGER NOT NULL, CHECK(winner<>fallen)
);
CREATE INDEX field_wins ON field_kills(winner,created DESC);
CREATE INDEX field_losses ON field_kills(fallen,created DESC);
`, `
CREATE TABLE myth_kills(
 id TEXT PRIMARY KEY, zone INTEGER NOT NULL, boss INTEGER NOT NULL,
 honors TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX myth_by_land ON myth_kills(zone,created DESC);
`, `
CREATE TABLE admissions(
 device TEXT PRIMARY KEY REFERENCES devices(key) ON DELETE CASCADE,
 source TEXT NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX admission_cohort ON admissions(source);
`, `
CREATE TABLE wx_accounts(
 subject TEXT PRIMARY KEY, aid INTEGER NOT NULL UNIQUE REFERENCES accounts, created INTEGER NOT NULL
);
CREATE TABLE wx_devices(
 device TEXT PRIMARY KEY REFERENCES devices(key) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('local','test','wechat')), created INTEGER NOT NULL
);
`, `
CREATE TABLE letters(
 id INTEGER PRIMARY KEY, sender INTEGER NOT NULL REFERENCES heroes,
 recipient INTEGER NOT NULL REFERENCES heroes, nonce TEXT NOT NULL, body TEXT NOT NULL,
 created INTEGER NOT NULL, opened INTEGER NOT NULL DEFAULT 0,
 UNIQUE(sender,nonce), CHECK(sender<>recipient)
);
CREATE INDEX letters_sent ON letters(sender,recipient,id DESC);
CREATE INDEX letters_arrived ON letters(recipient,sender,opened,id DESC);
CREATE TABLE objections(
 id INTEGER PRIMARY KEY, reporter INTEGER NOT NULL REFERENCES heroes, target INTEGER NOT NULL REFERENCES heroes,
 nonce TEXT NOT NULL, reason INTEGER NOT NULL, details TEXT NOT NULL, evidence TEXT NOT NULL, created INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','reviewed','dismissed')), handled INTEGER NOT NULL DEFAULT 0,
 UNIQUE(reporter,nonce),CHECK(reporter<>target)
);
CREATE INDEX report_status ON objections(status,created DESC);
CREATE TABLE silences(
 owner INTEGER PRIMARY KEY REFERENCES heroes, reason TEXT NOT NULL, expires INTEGER NOT NULL
);
`, `
CREATE TABLE spawn_variants(
 scope TEXT NOT NULL, nest INTEGER NOT NULL, lucky INTEGER NOT NULL CHECK(lucky IN (0,1)), PRIMARY KEY(scope,nest)
);
`]
