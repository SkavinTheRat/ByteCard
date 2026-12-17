import io
import json
import contextlib
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "tools" / "gen-cards" / "out" / "ds-l08-l09"
cards = [json.loads(path.read_text(encoding="utf-8")) for path in OUT.glob("ds-l*.json")]
by_id = {card["id"]: card for card in cards}
assert len(cards) == 190
assert len(by_id) == 190
assert sum(card["id"].startswith("ds-l08-") for card in cards) == 70
assert sum(card["id"].startswith("ds-l09-") for card in cards) == 120
assert [sum(card["difficulty"] == level for card in cards) for level in (1, 2, 3)] == [57, 76, 57]
for lecture, expected in (("08", 70), ("09", 120)):
    group = sorted((card for card in cards if card["id"].startswith(f"ds-l{lecture}-")), key=lambda card: card["id"])
    assert [card["sortOrder"] for card in group] == list(range(1, expected + 1))
    assert all(card["tags"][0] == f"课程:L{lecture}" for card in group)
for card in cards:
    if card.get("code"):
        compile(card["code"], f"{card['id']}.py", "exec")

def namespace(card_id):
    scope = {}
    exec(by_id[card_id]["code"], scope)
    return scope

scope = namespace("ds-l08-028")
assert scope["bubbleSort"]([5, 2, 3, 6, 1, 4]) == [1, 2, 3, 4, 5, 6]
assert scope["bubbleSort"]([1, 2, 3, 4]) == [1, 2, 3, 4]
scope = namespace("ds-l08-033")
assert scope["selection_sort"]([5, 8, 5, 2, 9]) == [2, 5, 5, 8, 9]
scope = namespace("ds-l08-045")
first = scope["ListNode"](10)
second = scope["ListNode"](11)
first.next = second
linked = scope["LinkedList"]()
linked.head = first
assert linked.head.next.val == 11
scope = namespace("ds-l09-053")
tree = SimpleNamespace(
    key="A",
    left=SimpleNamespace(key="B", left=SimpleNamespace(key="D", left=None, right=None), right=SimpleNamespace(key="E", left=None, right=None)),
    right=SimpleNamespace(key="C", left=SimpleNamespace(key="F", left=None, right=None), right=SimpleNamespace(key="G", left=None, right=None)),
)
output = io.StringIO()
with contextlib.redirect_stdout(output):
    scope["preorder"](tree)
assert output.getvalue().split() == ["A", "B", "D", "E", "C", "F", "G"]
scope = namespace("ds-l09-084")
graph = scope["Graph"]()
graph.add_edge("A", "B", 4)
assert graph.get_vertex("A").get_neighbour(graph.get_vertex("B")) == 4
assert list(graph.get_vertex("B").get_allneighbours()) == []
scope = namespace("ds-l09-103")
edges = [
    [(1, 2), (2, 5)],
    [(2, 1), (3, 4)],
    [(3, 1), (4, 6)],
    [(4, 2), (5, 3)],
    [(5, 1)],
    [],
]
distance, previous = scope["dijkstra"](edges, 0)
assert distance == [0, 2, 3, 4, 6, 7]
assert previous[5] == 3
scope = namespace("ds-l09-109")
floyd = scope["Graph"](3)
floyd.add_edge(0, 1, 2)
floyd.add_edge(1, 2, 3)
floyd.add_edge(0, 2, 10)
floyd.floyd_warshall()
assert floyd.D[0][2] == 5
assert floyd.P[0][2] == 1
print(f"verified {len(cards)} cards; compiled {sum(bool(card.get('code')) for card in cards)} code cards; algorithm examples passed")
