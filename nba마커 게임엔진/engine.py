"""가상 3대3 연습 리그. 한 턴에 양 팀이 한 번씩 공격한다."""
import hashlib
import json
import sqlite3
from dataclasses import dataclass, field

VERSION = "5.0-preview.1"
ROUNDS = 12
ATTACK = ("돌파", "풀업3", "킥아웃")
DEFENSE = ("압박", "페인트존", "균형")
TRAIN = ("돌파", "풀업3", "킥아웃", "회복")
TEAMS = ("하늘", "파도", "바위")


@dataclass
class Career:
    games: int = 0
    wins: int = 0
    turn: int = 0
    home: int = 0
    away: int = 0
    points: int = 0
    assists: int = 0
    fatigue: int = 0
    trust: int = 50
    focus: str = ""
    skills: dict = field(default_factory=lambda: dict.fromkeys(ATTACK, 0))
    history: dict = field(default_factory=lambda: {t: [] for t in TEAMS})

    @property
    def team(self):
        return TEAMS[self.games % len(TEAMS)]

    def matchup(self):
        recent = self.history[self.team][-6:]
        counter = max(ATTACK, key=recent.count)
        if recent.count(counter) < 3:
            counter = ATTACK[self.games % len(TEAMS)]
        call = ATTACK[(ATTACK.index(counter) + 1) % 3]
        return counter, call

    def manual(self, mode):
        close = self.turn >= ROUNDS - 3 and abs(self.home - self.away) <= 5
        return (mode == "직접" or (mode in ("클러치", "주요") and close)
                or (mode == "주요" and self.turn in (0, 5, 8)))

    def resolve(self, seed, index, attack, defense=""):
        if not self.focus:
            if attack not in TRAIN or defense:
                raise ValueError("경기 전 훈련을 선택하세요")
            return dict(training=attack, team=self.team)
        if attack not in ATTACK or defense not in DEFENSE:
            raise ValueError("잘못된 행동")
        counter, call = self.matchup()

        def hit(domain, chance):
            key = json.dumps([VERSION, seed, index, domain]).encode()
            number = int.from_bytes(hashlib.sha256(key).digest()[:8], "big")
            return number / 2**64 < chance

        # 가상 밸런스 계수. 실측 NBA 데이터와 무관하다.
        chance = {"돌파": .53, "풀업3": .35, "킥아웃": .37}[attack]
        chance += .008 * self.skills[attack] - .004 * self.fatigue
        chance += .03 if attack == call else 0
        chance -= .14 if attack == counter else 0
        scored = (2 if attack == "돌파" else 3) if hit("shot", chance) else 0
        outside = hit("opponent", (.55, .32, .42)[self.games % 3])
        allowed = (.36 if outside else .53)
        if defense != "균형":
            allowed += -.12 if outside == (defense == "압박") else .09
        conceded = (3 if outside else 2) if hit("defense", allowed) else 0
        return dict(team=self.team, attack=attack, defense=defense, call=call,
                    counter=counter, scored=scored, conceded=conceded,
                    opponent="외곽" if outside else "골밑")

    def apply(self, event):
        if "training" in event:
            self.focus = event["training"]
            self.fatigue = max(0, self.fatigue - (15 if self.focus == "회복" else 5))
            return
        action = event["attack"]
        self.history[self.team].append(action)
        self.history[self.team] = self.history[self.team][-6:]
        self.home += event["scored"]
        self.away += event["conceded"]
        if action == "킥아웃":
            self.assists += int(bool(event["scored"]))
        else:
            self.points += event["scored"]
        if action == self.focus:
            self.skills[action] = min(10, self.skills[action] + 1)
            self.focus = "훈련 반영"
        self.trust = max(0, min(100, self.trust + (1 if action == event["call"] else -1)))
        self.fatigue = min(20, self.fatigue + int(action == "돌파" or event["defense"] == "압박"))
        self.turn += 1
        if self.turn >= ROUNDS and self.home != self.away:
            self.wins += int(self.home > self.away)
            self.games += 1
            self.turn = self.home = self.away = 0
            self.focus = ""


class Save:
    def __init__(self, path, seed):
        self.db = sqlite3.connect(path)
        with self.db:
            self.db.execute("CREATE TABLE IF NOT EXISTS meta(id INTEGER PRIMARY KEY, version, seed)")
            self.db.execute("CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, body TEXT)")
            self.db.execute("INSERT OR IGNORE INTO meta VALUES(1,?,?)", (VERSION, seed))
        version, self.seed = self.db.execute("SELECT version,seed FROM meta WHERE id=1").fetchone()
        if version != VERSION:
            raise ValueError("다른 버전의 세이브입니다")
        self.state = Career()
        self.index = 0
        for i, body in self.db.execute("SELECT id,body FROM events ORDER BY id"):
            event = json.loads(body)
            expected = self.state.resolve(self.seed, self.index,
                                          event.get("training", event.get("attack")),
                                          event.get("defense", ""))
            if i != self.index + 1 or event != expected:
                raise ValueError("기록 검증 실패")
            self.state.apply(event)
            self.index += 1

    def play(self, attack, defense=""):
        event = self.state.resolve(self.seed, self.index, attack, defense)
        with self.db:
            self.db.execute("INSERT INTO events VALUES(?,?)",
                            (self.index + 1, json.dumps(event, ensure_ascii=False)))
        self.state.apply(event)
        self.index += 1
        return event
