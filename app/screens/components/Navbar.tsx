import Link from "next/link";

export default function Navbar() {
    return (
        <>
            <header className="w-full h-1/6 flex-1 p-5 border-b-2">
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-extrabold text-zinc-700">MissingLink</h1>
                    <Link href={'https://youtu.be/dQw4w9WgXcQ?si=nJkRMyo1NW4PGKNj'} target="_blank">
                        <button className="px-6 py-3 bg-zinc-700 rounded-md text-lg font-bold text-zinc-100 hover:bg-zinc-400 hover:text-white ease-in duration-200">Contact Us</button>
                    </Link>
                </div>
            </header>
        </> 
    )
}