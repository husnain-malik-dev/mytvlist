"use client"
import React from 'react'
import { Button } from "./ui/button";
import { BookmarkPlus } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";

function AddToListBtn() {
    const { isLoaded, userId } = useAuth();
    const router = useRouter();
    const { pending } = useFormStatus();

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        if (!isLoaded) return; // Ensure auth is loaded
        if (!userId) {
            // Redirect to sign-in page if the user is not logged in
            event.preventDefault();
            router.push("/sign-in");
        }
    }

    return (
        <div className="min-w-0">
            <Button
                variant={"outline"}
                className="h-10 w-full justify-center gap-1 rounded-xl px-4 sm:w-auto sm:min-w-[136px]"
                type="submit"
                disabled={!isLoaded || pending}
                onClick={handleClick}
            >
                {pending ? "Saving..." : "Add To List"}
                <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            </Button>
        </div>
    )
}

export default AddToListBtn;
