import sqlite3
import tempfile
import unittest
from pathlib import Path
from engine import Career, Save, ATTACK, DEFENSE, ROUNDS


class Tests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "test.sqlite3"

    def open(self):
        game = Save(self.path, "fixture")
        self.addCleanup(game.db.close)
        return game

    def test_resume(self):
        game = self.open()
        game.play("돌파")
        for _ in range(4):
            game.play("돌파", "압박")
        resumed = self.open()
        self.assertEqual(game.state, resumed.state)
        expected = game.state.resolve(game.seed, game.index, "풀업3", "균형")
        self.assertEqual(expected, resumed.play("풀업3", "균형"))
        with self.assertRaises(sqlite3.IntegrityError):
            game.play("돌파", "압박")
        self.assertEqual(game.index, 5)

    def test_career(self):
        g = self.open()
        s = g.state
        scored = wins = home = away = 0
        while s.games < 100:
            if not s.focus:
                g.play("회복")
            e = g.play(ATTACK[g.index % 3], DEFENSE[g.index % 3])
            scored += e["scored"]
            home += e["scored"]
            away += e["conceded"]
            if not s.focus:
                self.assertNotEqual(home, away)
                wins += int(home > away)
                home = away = 0
        self.assertEqual(scored, s.points + 3*s.assists)
        self.assertEqual(wins, s.wins)
        self.assertEqual(s, self.open().state)

    def test_adaptation(self):
        g = self.open()
        g.play("풀업3")
        for _ in range(3):
            g.play("풀업3", "균형")
        self.assertEqual(g.state.matchup()[0], "풀업3")
        self.assertEqual(g.state.skills["풀업3"], 1)

    def test_overtime(self):
        s = Career(turn=ROUNDS-1, focus="회복")
        e = s.resolve("test", 1, "돌파", "균형")
        s.apply(dict(e, scored=0, conceded=0))
        self.assertEqual(s.turn, ROUNDS)
        self.assertTrue(s.manual("클러치"))
        self.assertFalse(s.manual("자동"))
        s.apply(dict(e, scored=2, conceded=0))
        self.assertEqual(s.wins, 1)

    def test_reject_invalid(self):
        g = self.open()
        with self.assertRaises(ValueError):
            g.play("없는 훈련")
        self.assertEqual(g.index, 0)
        g.play("회복")
        with g.db:
            g.db.execute("UPDATE events SET body='{}'")
        with self.assertRaises(ValueError):
            self.open()
