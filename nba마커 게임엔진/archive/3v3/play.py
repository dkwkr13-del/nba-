import argparse
import secrets
from engine import Save, ATTACK, DEFENSE, TRAIN, ROUNDS

MODES = ("자동", "주요", "클러치", "직접")


def choose(options):
    while True:
        value = input("  ".join(f"{i} {v}" for i, v in enumerate(options, 1)) + " > ").strip()
        if value == "q":
            raise EOFError
        if value in options:
            return value
        if value in map(str, range(1, len(options) + 1)):
            return options[int(value) - 1]


def main(save):
    s = save.state
    print("3대3 연습 리그 | 숫자로 선택 · q 종료 · 매 턴 자동 저장")
    while True:
        print(f"\n{s.games+1}경기 vs {s.team} | 통산 {s.wins}승 {s.games-s.wins}패 "
              f"{s.points}득점 {s.assists}도움 | 감독 신뢰 {s.trust} | 피로 {s.fatigue}/20")
        if not s.focus:
            print("훈련 선택", s.skills)
            save.play(choose(TRAIN))
        print("진행 방식")
        mode = choose(MODES)
        while s.focus:
            counter, call = s.matchup()
            print(f"{s.turn+1}/{ROUNDS} | {s.home}-{s.away} | 상대 견제 {counter} · 감독 주문 {call}")
            if s.manual(mode):
                attack = choose(ATTACK + ("방식 변경",))
                if attack == "방식 변경":
                    mode = choose(MODES)
                    continue
                defense = choose(DEFENSE)
            else:
                attack, defense = call, "균형"
            home, away = s.home, s.away
            e = save.play(attack, defense)
            print(f"{attack} +{e['scored']} / {defense} 상대 {e['opponent']} +{e['conceded']}")
            if not s.focus:
                a, b = home + e["scored"], away + e["conceded"]
                print("승리" if a > b else "패배", a, "-", b)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--save", default="career.sqlite3")
    args = parser.parse_args()
    game = Save(args.save, secrets.token_hex(16))
    try:
        main(game)
    except (EOFError, KeyboardInterrupt):
        print("\n마지막 확정 턴까지 저장됨")
    finally:
        game.db.close()
