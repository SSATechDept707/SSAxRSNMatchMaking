import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, } from "recharts";

type AppRow = {
    applications: number;
    candidates: number
};

type breakdown = {
    both_type: number;
    prehire_only: number;
    permanent_only: number;
    unclassified: number;

    both_outcomes: number;
    fulltime_onky: number;
    attachement_only: number;
    neither_outcome: number;
    //basically applicants not yet accepted
    outcome_not_recorded: number;
}

type AnalyticsData = {
    applications: AppRow[];
    breakdown: Breakdown;
};


////////////////////////////////////
/* ---------- helpers ---------- */
//////////////////////////////////
const LIGHT = [254, 226, 226];
const DEEP = [153, 27, 27];

function shade(apps: number, maxApps: number) {
    const t = maxApps <= 1
        ? 0.5
        : 0.15 + 0.85 * ((apps - 1) / (maxApps - 1));

    const c = LIGHT.map((l, i) =>
        Math.round(l + (DEEP[i] - l) * t)
    );

    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}
/* ---------- card that fades in ---------- */

function FadeCard({
    title,
    subtitle,
    delay = 0,
    action,
    children,
}: {
    title: string;
    subtitle: string;
    delay?: number;
    action?: React.ReactNode;
    children: React.ReactNode;
}) {
    const [shown, setShown] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setShown(true), 30);
        return () => clearTimeout(t);
    }, []);

    return (
        <div
            style={{ transitionDelay: `${delay}ms` }}
            className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 transition-all duration-700 ease-out ${shown
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4"
                }`}
        >
            <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                <div>
                    <h2 className="text-lg font-bold text-[#262261]">
                        {title}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        {subtitle}
                    </p>
                </div>
                {action}
            </div>

            {children}
        </div>
    );
}


/* ---------- tooltip for the stacked bar ---------- */

type TipItem = {
    dataKey?: string | number;
    name?: string;
    value?: number
};

function AppTooltip({
    active,
    payload,
    hoverKey,
}: {
    active?: boolean;
    payload?: TipItem[];
    hoverKey: string | null;
}) {
    if (!active || !payload?.length) return null;

    const item =
        payload.find((p) => p.dataKey === hoverKey) ?? payload[0];

    return (
        <div className="bg-white border border-gray-200 rounded-lg shadow px-3 py-2 text-sm">
            <p className="font-semibold text-[#262261]">
                {item.name}
            </p>
            <p className="text-gray-600">
                {item.value} candidates
            </p>
        </div>
    );
}

function VennDiagram({
    leftLabel, rightLabel, leftOnly, rightOnly, both, leftColour, rightColour
}: {
    leftLabel: string;
    rightLabel: string;
    leftOnly: number;
    rightOnly: number;
    both: number;
    leftColour: string;
    rightColour: string;
}) {
    return (
        <div className="w-full max-w-[360px] mx-auto">
            <div className="relative h-[225px] w-full">

                {/* Left circle */}
                <div
                    className="absolute left-[4px] top-[10px] w-[205px] h-[205px] rounded-full border-2"
                    style={{
                        backgroundColor: `${leftColour}30`,
                        borderColor: leftColour,
                    }}
                />

                {/* Right circle */}
                <div
                    className="absolute left-[135px] top-[10px] w-[205px] h-[205px] rounded-full border-2"
                    style={{
                        backgroundColor: `${rightColour}30`,
                        borderColor: rightColour,
                    }}
                />

                {/* Circle headings */}
                <div className="absolute left-[15px] top-[35px] w-[115px] text-center text-xs font-bold text-[#262261]">
                    {leftLabel}
                </div>

                <div className="absolute right-[5px] top-[35px] w-[115px] text-center text-xs font-bold text-[#262261]">
                    {rightLabel}
                </div>

                {/* Left-only count */}
                <div className="absolute left-[25px] top-[95px] w-[85px] text-center z-10">
                    <p className="text-2xl font-bold text-[#262261]">
                        {leftOnly}
                    </p>
                    <p className="text-[10px] text-gray-600">
                        {leftLabel} only
                    </p>
                </div>

                {/* Intersection count */}
                <div className="absolute left-[135px] top-[95px] w-[85px] text-center z-10">
                    <p className="text-2xl font-bold text-[#262261]">
                        {both}
                    </p>
                    <p className="text-[10px] text-gray-700 font-semibold">
                        Both
                    </p>
                </div>

                {/* Right-only count */}
                <div className="absolute right-[5px] top-[95px] w-[85px] text-center z-10">
                    <p className="text-2xl font-bold text-[#262261]">
                        {rightOnly}
                    </p>
                    <p className="text-[10px] text-gray-600">
                        {rightLabel} only
                    </p>
                </div>
            </div>

            <div className="flex justify-center gap-5 flex-wrap text-xs text-gray-500">
                <div className="flex items-center gap-1.5">
                    <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: leftColour }}
                    />
                    {leftLabel}
                </div>

                <div className="flex items-center gap-1.5">
                    <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: rightColour }}
                    />
                    {rightLabel}
                </div>
            </div>
        </div>
    );
}


/* ---------- main component ---------- */

export default function Analytics() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [hoverKey, setHoverKey] = useState<string | null>(null);

    useEffect(() => {
        fetch("/api/admin?analytics=true")
            .then((r) => {
                if (!r.ok) {
                    throw new Error("Failed to load analytics");
                }
                return r.json();
            })
            .then(setData)
            .catch((e) => setError(e.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <p className="text-gray-400 text-sm">Loading analytics...</p>;
    if (error || !data) return <p className="text-red-500 text-sm">{error || "No data"}</p>;

    const breakdown = data.breakdown
    const submitted = data.applications.filter((a) => a.applications > 0);
    const notSubmitted = data.applications.find((a) => a.applications === 0)?.candidates ?? 0;
    const maxApps = Math.max(1, ...submitted.map((a) => a.applications));
    const yesRow: Record<string, string | number> = { name: "Yes" };
    submitted.forEach((a) => { yesRow[`a${a.applications}`] = a.candidates; });
    const barData = [yesRow, { name: "No", none: notSubmitted }];

    return (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

            {/* APPLICATION DISTRIBUTION */}
            <FadeCard
                title="Applications submitted"
                subtitle="How many applications have been sent"
                action={
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                        Fewer
                        <div
                            className="h-2 w-24 rounded"
                            style={{
                                background: `linear-gradient(to right, ${shade(1, 2)}, ${shade(2, 2)})`,
                            }}
                        />
                        More candidates
                    </div>
                }
            >
                <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={barData}
                            margin={{
                                top: 10,
                                right: 20,
                                left: 0,
                                bottom: 0,
                            }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#eee"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="name"
                                tick={{ fontSize: 12 }}
                            />

                            <YAxis
                                allowDecimals={false}
                                tick={{ fontSize: 12 }}
                            />

                            <Tooltip
                                cursor={false}
                                content={
                                    <AppTooltip hoverKey={hoverKey} />
                                }
                            />

                            {submitted.map((a) => (
                                <Bar
                                    key={a.applications}
                                    dataKey={`a${a.applications}`}
                                    name={`${a.applications} application${a.applications === 1 ? "" : "s"}`}
                                    stackId="s"
                                    fill={shade(
                                        a.applications,
                                        maxApps
                                    )}
                                    stroke="#fff"
                                    animationDuration={1200}
                                    onMouseEnter={() =>
                                        setHoverKey(`a${a.applications}`)
                                    }
                                    onMouseLeave={() =>
                                        setHoverKey(null)
                                    }
                                />
                            ))}

                            <Bar
                                dataKey="none"
                                name="Not submitted"
                                stackId="s"
                                fill="#94a3b8"
                                animationDuration={1200}
                                onMouseEnter={() =>
                                    setHoverKey("none")
                                }
                                onMouseLeave={() =>
                                    setHoverKey(null)
                                }
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </FadeCard>

            {/* APPLICATION TYPES */}
            <FadeCard
                title="Application types"
                subtitle="Distribution of pre-hire and permanent applications"
                delay={150}
            >
                <VennDiagram
                    leftLabel="Pre-hire"
                    rightLabel="Permanent"
                    leftOnly={breakdown.prehire_only}
                    both={breakdown.both_types}
                    rightOnly={breakdown.permanent_only}
                    leftColour="#262261"
                    rightColour="#dc2626"
                />

                {breakdown.unclassified > 0 && (
                    <p className="text-xs text-gray-400 text-center mt-4">
                        {breakdown.unclassified} unclassified applications
                    </p>
                )}
            </FadeCard>

            {/* EMPLOYMENT OUTCOMES */}
            <FadeCard
                title="Employment outcomes"
                subtitle="Full-time employment and attachment placements"
                delay={300}
            >
                <VennDiagram
                    leftLabel="Full-time"
                    rightLabel="Attachment"
                    leftOnly={breakdown.fulltime_only}
                    both={breakdown.both_outcomes}
                    rightOnly={breakdown.attachment_only}
                    leftColour="#262261"
                    rightColour="#0d9488"
                />

                <div className="flex flex-wrap justify-center gap-4 mt-4 text-xs text-gray-500">
                    <span>
                        Neither: {breakdown.neither_outcome}
                    </span>

                    <span>
                        Not fully recorded: {breakdown.outcome_not_recorded}
                    </span>
                </div>
            </FadeCard>

        </div>
    );
}