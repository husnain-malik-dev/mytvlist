"use client";

import { useState } from "react";
import { handleAddToListAction } from "@/app/actions";
import AddToListBtn from "@/components/AddToListBtn";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";

const ratingLabels = [
  { value: "10", label: "(10) Masterpiece" },
  { value: "9", label: "(9) Great" },
  { value: "8", label: "(8) Very Good" },
  { value: "7", label: "(7) Good" },
  { value: "6", label: "(6) Fine" },
  { value: "5", label: "(5) Average" },
  { value: "4", label: "(4) Bad" },
  { value: "3", label: "(3) Very Bad" },
  { value: "2", label: "(2) Horrible" },
  { value: "1", label: "(1) Appalling" },
];

type TitleListFormProps = {
  mediaType: "movie" | "tv";
  showId: string;
  currentRating?: number;
};

export default function TitleListForm({
  mediaType,
  showId,
  currentRating,
}: TitleListFormProps) {
  const [rating, setRating] = useState(
    currentRating && currentRating >= 1 && currentRating <= 10
      ? currentRating.toString()
      : "",
  );

  async function saveTitle(formData: FormData) {
    const selectedRating = formData.get("showRating");

    if (typeof selectedRating !== "string" || !/^(?:[1-9]|10)$/.test(selectedRating)) {
      toast({
        title: "Rating required",
        description: "Select a rating before adding this title to your list.",
        variant: "destructive",
      });
      return;
    }

    try {
      await handleAddToListAction(formData);
      toast({
        title: "Saved to your list",
        description: "Your title and rating were saved successfully.",
      });
    } catch {
      toast({
        title: "Could not save title",
        description: "Please try again in a moment.",
        variant: "destructive",
      });
    }
  }

  return (
    <form
      action={saveTitle}
      className="grid w-full max-w-md grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-2 sm:flex sm:w-auto sm:max-w-none"
    >
      <input type="hidden" name="mediaType" value={mediaType} />
      <input type="hidden" name="showId" value={showId} />
      <input type="hidden" name="showRating" value={rating} />
      <AddToListBtn />
      <Select value={rating} onValueChange={setRating}>
        <SelectTrigger className="h-10 w-full rounded-full border-border/70 bg-card/80 text-xs sm:w-[170px]">
          <SelectValue placeholder="Rate title" />
        </SelectTrigger>
        <SelectContent>
          {ratingLabels.map((rating) => (
            <SelectItem key={rating.value} value={rating.value}>
              {rating.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </form>
  );
}
