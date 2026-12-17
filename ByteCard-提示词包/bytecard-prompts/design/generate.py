from render_study import render_study
from render_me import render_bookmarks, render_me, render_month
from render_boards import cover_collection, theme_overview


def main() -> None:
    for theme in ("dark", "light", "medieval"):
        render_study(theme)
    render_me()
    render_month()
    render_bookmarks()
    render_me(False, "09-calendar-collapsed.png")
    render_study("light", feedback=True)
    cover_collection()
    theme_overview()
    print("Rendered 10 PNG files in design/renders/")


if __name__ == "__main__":
    main()
