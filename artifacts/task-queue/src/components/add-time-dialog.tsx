import { useState } from "react";
import { format, addHours, addDays } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddTimeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: number | null;
  onSubmit: (id: number, data: { hours?: number; newDueDate?: string }) => void;
  isLoading?: boolean;
}

export function AddTimeDialog({ open, onOpenChange, taskId, onSubmit, isLoading }: AddTimeDialogProps) {
  const [mode, setMode] = useState<"preset" | "custom">("preset");
  const [customDate, setCustomDate] = useState<Date>(new Date());
  const [customTime, setCustomTime] = useState("12:00");

  const handlePreset = (hours: number) => {
    if (!taskId) return;
    onSubmit(taskId, { hours });
  };

  const handleCustomSubmit = () => {
    if (!taskId) return;
    const [hours, minutes] = customTime.split(":");
    const finalDate = new Date(customDate);
    finalDate.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
    onSubmit(taskId, { newDueDate: finalDate.toISOString() });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Extend Task Deadline</DialogTitle>
          <DialogDescription>Add more time to complete this task.</DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-6">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Quick Extend</Label>
            <div className="grid grid-cols-3 gap-3">
              <Button type="button" variant="outline" className="h-12" onClick={() => handlePreset(1)} disabled={isLoading}>
                +1 Hour
              </Button>
              <Button type="button" variant="outline" className="h-12" onClick={() => handlePreset(3)} disabled={isLoading}>
                +3 Hours
              </Button>
              <Button type="button" variant="outline" className="h-12" onClick={() => handlePreset(24)} disabled={isLoading}>
                +1 Day
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or set custom date</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Custom Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full pl-3 text-left font-normal",
                      !customDate && "text-muted-foreground"
                    )}
                  >
                    {customDate ? format(customDate, "PPP") : <span>Pick a date</span>}
                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={customDate}
                    onSelect={(date) => date && setCustomDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>Custom Time</Label>
              <Input 
                type="time" 
                value={customTime} 
                onChange={(e) => setCustomTime(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleCustomSubmit} disabled={isLoading}>
            {isLoading ? "Saving..." : "Set New Deadline"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
