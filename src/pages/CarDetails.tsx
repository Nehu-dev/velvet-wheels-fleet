import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Gauge, Zap, Clock, ShoppingCart } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { User } from "@supabase/supabase-js";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input"; // added

export default function CarDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();

  // new states
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [pickupLocation, setPickupLocation] = useState<string>("");
  const [returnLocation, setReturnLocation] = useState<string>("");
  const [phoneNumber, setPhoneNumber] = useState<string>("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      // try to prefill phone if available in user metadata
      setPhoneNumber((session?.user?.user_metadata as any)?.phone ?? "");
    });
  }, []);

  const { data: car, isLoading } = useQuery({
    queryKey: ["car", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cars")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const handleAddToCart = async () => {
    if (!user) {
      toast.error("Please sign in to add items to cart");
      navigate("/auth");
      return;
    }

    if (!startDate || !endDate) {
      toast.error("Please select rental dates");
      return;
    }

    if (!startTime || !endTime) {
      toast.error("Please select pickup and return times");
      return;
    }

    if (!pickupLocation.trim() || !returnLocation.trim()) {
      toast.error("Please enter pickup and return locations");
      return;
    }

    if (!phoneNumber.trim()) {
      toast.error("Please provide a contact phone number");
      return;
    }

    if (startDate >= endDate) {
      toast.error("End date must be after start date");
      return;
    }

    const rentalDays = differenceInDays(endDate, startDate);

    // combine date + time into ISO-like strings (adjust as needed for your DB)
    const pickupDatetime = `${format(startDate, "yyyy-MM-dd")} ${startTime}`;
    const returnDatetime = `${format(endDate, "yyyy-MM-dd")} ${endTime}`;

    const { error } = await supabase.from("cart_items").upsert({
      user_id: user.id,
      car_id: id!,
      rental_days: rentalDays,
      start_date: format(startDate, "yyyy-MM-dd"),
      end_date: format(endDate, "yyyy-MM-dd"),
      pickup_time: pickupDatetime,
      return_time: returnDatetime,
      pickup_location: pickupLocation,
      return_location: returnLocation,
      phone_number: phoneNumber,
    });

    if (error) {
      toast.error("Failed to add to cart");
      return;
    }

    toast.success("Added to cart!");
    navigate("/cart");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!car) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 text-center">
          <h1 className="text-2xl">Car not found</h1>
        </div>
      </div>
    );
  }

  const rentalDays = startDate && endDate ? differenceInDays(endDate, startDate) : 0;
  const totalPrice = rentalDays * Number(car.price_per_day);

  return (
    <div className="min-h-screen bg-blue-500">
      <Navbar />
      
      <div className="pt-24 pb-16">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="animate-fade-in flex items-center justify-center">
              {car.image_url && (
                <img 
                  src={car.image_url} 
                  alt={car.name}
                  className="w-full h-auto aspect-video object-cover rounded-lg shadow-luxury"
                />
              )}
            </div>

            <div className="space-y-6 animate-slide-up">
              <div>
                <Badge className="mb-4 bg-primary text-primary-foreground">
                  {car.segment.toUpperCase()}
                </Badge>
                <h1 className="text-5xl font-bold mb-2 bg-white bg-clip-text text-transparent">
                  {car.name}
                </h1>
                <p className="text-xl text-black">{car.brand}</p>
              </div>

              {car.description && (
                <p className="text-foreground leading-relaxed">{car.description}</p>
              )}

              <Card className="bg-blue-950 border-border">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Performance</h3>
                  <div className="grid grid-cols-3 gap-4">
                    {car.horsepower && (
                      <div className="text-center">
                        <Gauge className="h-8 w-8 text-primary mx-auto mb-2" />
                        <p className="text-2xl font-bold">{car.horsepower}</p>
                        <p className="text-sm text-muted-foreground">Horsepower</p>
                      </div>
                    )}
                    {car.top_speed && (
                      <div className="text-center">
                        <Zap className="h-8 w-8 text-primary mx-auto mb-2" />
                        <p className="text-2xl font-bold">{car.top_speed}</p>
                        <p className="text-sm text-muted-foreground">Top Speed (mph)</p>
                      </div>
                    )}
                    {car.acceleration && (
                      <div className="text-center">
                        <Clock className="h-8 w-8 text-primary mx-auto mb-2" />
                        <p className="text-2xl font-bold">{car.acceleration}</p>
                        <p className="text-sm text-muted-foreground">0-60 mph</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-blue-950 border-border">
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-semibold">Select Rental Period</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          // variant="outline"
                          className={cn(
                            "justify-start text-left font-normal",
                            !startDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {startDate ? format(startDate, "PPP") : "Start Date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={startDate}
                          onSelect={setStartDate}
                          disabled={(date) => date < new Date()}
                        />
                      </PopoverContent>
                    </Popover>

                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          // variant="outline"
                          className={cn(
                            "justify-start text-left font-normal",
                            !endDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {endDate ? format(endDate, "PPP") : "End Date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={endDate}
                          onSelect={setEndDate}
                          disabled={(date) => !startDate || date <= startDate}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* new: time inputs */}
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <div>
                      <label className="text-sm text-muted-foreground block mb-1">Pickup time</label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full rounded-md border border-border bg-white text-black bg-input px-3 py-2 "
                      />
                    </div>
                    <div>
                      <label className="text-sm text-muted-foreground block mb-1">Return time</label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full rounded-md border border-border text-black bg-input px-3 py-2 bg-white"
                      />
                    </div>
                  </div>

                  {/* new: location inputs */}
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <div>
                      <label className="text-sm text-white block mb-1">Pickup location</label>
                      <Input
                        placeholder=" Address"
                        value={pickupLocation}
                        onChange={(e) => setPickupLocation(e.target.value)}
                        className="text-black"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-white block mb-1">Return location</label>
                      <Input
                        placeholder=" Address"
                        value={returnLocation}
                        onChange={(e) => setReturnLocation(e.target.value)}
                        className="text-black"
                      />
                    </div>
                  </div>

                  {/* new: phone input */}
                  <div className="mt-4">
                    <label className="text-sm text-muted-foreground block mb-1">Contact phone</label>
                    <Input
                      placeholder="+91 00000 00000"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="text-black"
                    />
                  </div>

                  <div className="pt-4 border-t border-border">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-muted-foreground">Price per day:</span>
                      <span className="text-xl font-semibold">₹{car.price_per_day}</span>
                    </div>
                    {rentalDays > 0 && (
                      <>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-muted-foreground">Rental days:</span>
                          <span className="text-xl font-semibold">{rentalDays}</span>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-border">
                          <span className="text-lg font-semibold">Total:</span>
                          <span className="text-3xl font-bold text-primary">₹{totalPrice}</span>
                        </div>
                      </>
                    )}
                  </div>

                  <Button 
                    onClick={handleAddToCart}
                    className="w-full bg-gradient-gold hover:opacity-90 font-semibold"
                    size="lg"
                  >
                    <ShoppingCart className="mr-2 h-5 w-5" />
                    Add to Cart
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
