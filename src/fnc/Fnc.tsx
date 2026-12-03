import { INK, SketchDefs } from '../drawing/sketch';

const WALL_TOP = 230;
const FLOOR_LINE = 650;

export default function Fnc() {
    return (
        <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="xMidYMid meet"
            className="fixed inset-0 h-full w-full overflow-hidden bg-[#f7f5ef]"
            role="img"
            aria-label="The Finance and Controlling room, with a whiteboard showing three symbols, a desk with a computer, a safe, and an exit door."
        >
            <SketchDefs />

            <g filter="url(#wash)" opacity={0.9}>
                <rect x={-3000} y={-4000} width={7600} height={4000 + WALL_TOP} fill="#dfe4e6" />
                <rect x={-3000} y={WALL_TOP} width={7600} height={FLOOR_LINE - WALL_TOP} fill="#d5c9b9" />
                <rect x={-3000} y={FLOOR_LINE} width={7600} height={3000} fill="#d6d5d0" />
                <rect x={150} y={270} width={1300} height={300} fill="#e7ddd0" />
            </g>

            <g
                filter="url(#hand-drawn)"
                fill="none"
                stroke={INK}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <RoomStructure />
                <Whiteboard />
                <Safe />
                <ExitDoor />
                <Desk />
            </g>
        </svg>
    );
}

function RoomStructure() {
    return (
        <g>
            <path d={`M -3000 ${WALL_TOP} L 4600 ${WALL_TOP}`} />
            <path d={`M -3000 ${FLOOR_LINE} L 4600 ${FLOOR_LINE}`} />
            <path d="M 0 84 L 1600 84 M 0 128 L 1600 128" strokeWidth={5} />
            <path d="M 90 84 L 160 128 L 230 84 L 300 128 L 370 84 L 440 128 L 510 84" strokeWidth={3} />
            <path d="M 1090 84 L 1160 128 L 1230 84 L 1300 128 L 1370 84 L 1440 128 L 1510 84" strokeWidth={3} />
            <path d="M 200 650 L 530 690 M 1400 650 L 1070 690 M 800 650 L 800 1000" strokeWidth={2} />
            <rect x={300} y={285} width={250} height={22} rx={8} fill="#fff1c4" />
            <rect x={870} y={285} width={250} height={22} rx={8} fill="#fff1c4" />
        </g>
    );
}

function Whiteboard() {
    return (
        <g>
            <rect x={160} y={328} width={365} height={218} rx={8} fill="#b9b8b2" />
            <rect x={176} y={344} width={333} height={184} rx={3} fill="#fbfaf5" />
            <path d="M 210 546 L 200 586 M 476 546 L 486 586 M 190 586 L 496 586" strokeWidth={5} />
            <text x={244} y={450} fontSize={56} textAnchor="middle" stroke="none" fill="#1d1d1f">
                💰
            </text>
            <text x={342} y={450} fontSize={56} textAnchor="middle" stroke="none" fill="#1d1d1f">
                📈
            </text>
            <text x={440} y={450} fontSize={56} textAnchor="middle" stroke="none" fill="#1d1d1f">
                🧮
            </text>
            <path d="M 211 478 Q 342 490 475 478" stroke="#8a8f96" strokeWidth={2} />
            <rect x={414} y={322} width={44} height={8} rx={4} fill="#d64545" stroke="none" />
        </g>
    );
}

function Desk() {
    return (
        <g>
            <path d="M 520 638 L 1084 638 L 1135 702 L 480 702 Z" fill="#e8e4da" />
            <path d="M 520 702 L 1096 702 L 1070 924 L 544 924 Z" fill="#8a6c54" />
            <path d="M 559 718 L 773 718 L 773 842 L 559 842 Z" fill="#b18c6c" />
            <path d="M 793 718 L 1015 718 L 1015 842 L 793 842 Z" fill="#b18c6c" />
            <path d="M 559 780 L 773 780 M 793 780 L 1015 780" strokeWidth={3} />
            <path d="M 648 750 L 683 750 M 882 750 L 917 750 M 648 812 L 683 812 M 882 812 L 917 812" strokeWidth={4} />
            <path d="M 585 924 L 570 985 M 1030 924 L 1048 985" strokeWidth={8} />

            <rect x={760} y={435} width={205} height={142} rx={9} fill="#292c36" />
            <rect x={775} y={450} width={175} height={111} rx={3} fill="#496d7c" />
            <path d="M 820 488 L 845 507 L 820 527 M 857 529 L 900 529" stroke="#c8e3dc" strokeWidth={5} />
            <path d="M 861 578 L 861 615 M 826 620 L 896 620 L 909 638 L 813 638 Z" fill="#7f8589" />
            <path d="M 667 621 L 753 621 L 765 637 L 654 637 Z" fill="#d7d4cb" />
            <rect x={680} y={545} width={45} height={75} rx={4} fill="#45484f" />
            <path d="M 691 560 L 713 560 M 691 571 L 713 571" stroke="#777e86" strokeWidth={3} />
        </g>
    );
}

function Safe() {
    return (
        <g>
            <rect x={1080} y={415} width={206} height={230} rx={12} fill="#777d82" />
            <rect x={1097} y={432} width={172} height={196} rx={10} fill="#aeb4b6" />
            <circle cx={1123} cy={458} r={5} fill="#555b60" />
            <circle cx={1243} cy={458} r={5} fill="#555b60" />
            <circle cx={1123} cy={602} r={5} fill="#555b60" />
            <circle cx={1243} cy={602} r={5} fill="#555b60" />
            <text x={1183} y={472} fontSize={18} textAnchor="middle" stroke="none" fill="#303438">
                SAFE
            </text>
            <rect x={1144} y={489} width={82} height={30} rx={4} fill="#292c36" />
            <text x={1185} y={511} fontSize={19} textAnchor="middle" stroke="none" fill="#9fe7bd">
                ----
            </text>
            <rect x={1150} y={532} width={70} height={81} rx={4} fill="#565d61" />
            <g fill="#e6e2d9" stroke="none" fontSize={11} textAnchor="middle">
                <circle cx={1166} cy={548} r={5} />
                <circle cx={1185} cy={548} r={5} />
                <circle cx={1204} cy={548} r={5} />
                <circle cx={1166} cy={568} r={5} />
                <circle cx={1185} cy={568} r={5} />
                <circle cx={1204} cy={568} r={5} />
                <circle cx={1166} cy={588} r={5} />
                <circle cx={1185} cy={588} r={5} />
                <circle cx={1204} cy={588} r={5} />
            </g>
            <circle cx={1238} cy={537} r={8} fill="#5b8c52" />
            <path d="M 1054 645 L 1312 645" strokeWidth={4} />
        </g>
    );
}

function ExitDoor() {
    return (
        <g>
            <rect x={1340} y={365} width={190} height={285} fill="#28292d" />
            <path d="M 1440 365 L 1440 650" stroke="#505157" strokeWidth={3} />
            <circle cx={1370} cy={516} r={8} fill="#d4b366" />
            <rect x={1364} y={286} width={142} height={50} rx={5} fill="#3f7a58" />
            <circle cx={1390} cy={309} r={10} fill="#fffdf4" stroke="none" />
            <path
                d="M 1390 320 L 1390 328 M 1390 322 L 1380 330 M 1390 322 L 1401 329"
                stroke="#fffdf4"
                strokeWidth={4}
            />
            <path d="M 1413 311 L 1486 311 M 1475 301 L 1486 311 L 1475 321" stroke="#fffdf4" strokeWidth={5} />
            <path d="M 1322 650 L 1548 650" strokeWidth={6} />
        </g>
    );
}
