import Hero from "@/components/home/Hero";
import CTA from "../../../src/sections/CTA";
import VeciBackground from "@/components/background/VeciBackground";
import Problem from "@/components/sections/problem/Problem";
import HowItWorks from "@/components/sections/howWorks/HowItWorks";
import Discovery from "../../components/discovery/Discovery";


export default async function Home({ searchParams }: {
    searchParams: Promise<{ discover?: string | string[] }>;
}) {
    const initialType = (await searchParams).discover === "freelancers" ? "freelancers" : "all";
    return (
        <>
            <VeciBackground />

            <main className="relative z-10 min-w-0">
                
                <Discovery key={initialType} initialType={initialType} />
                <Hero
                    city="Köln"
                    country="Alemania"
                    />
            </main>
        </>
    );
}