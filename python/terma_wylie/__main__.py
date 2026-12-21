"""usage: terma-wylie [--to-wylie] [--] [text]   (reads standard input when no text is given)

    terma-wylie "bkra shis bde legs/"     Wylie (or mixed text) -> Tibetan
    terma-wylie --to-wylie "བཀྲ་ཤིས།"      Tibetan -> Wylie
    terma-wylie -- -text                  everything after -- is text
"""
import sys

from . import convert_mixed, to_wylie_mixed


def main(argv=None) -> int:
    for stream in (sys.stdin, sys.stdout, sys.stderr):
        if hasattr(stream, 'reconfigure'):
            stream.reconfigure(encoding='utf-8')
    back, words, rest = False, [], False
    for a in (sys.argv[1:] if argv is None else argv):
        if rest or a == '-' or not a.startswith('-'):
            words.append(a)
        elif a == '--':
            rest = True
        elif a in ('--to-wylie', '-w'):
            back = True
        elif a in ('--help', '-h'):
            print(__doc__)
            return 0
        else:
            print(f'terma-wylie: unknown option {a}\n{__doc__.splitlines()[0]}', file=sys.stderr)
            return 2
    text = ' '.join(words) if words else sys.stdin.read().rstrip('\n')
    print(to_wylie_mixed(text) if back else convert_mixed(text))
    return 0


if __name__ == '__main__':
    sys.exit(main())
