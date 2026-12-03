import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findBookingByToken } from "@/lib/bookings";
import { ManageBooking } from "@/components/forms/ManageBooking";

export const metadata: Metadata = { title: "Your Demo Booking", robots: { index: false, follow: false } };

export default async function BookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const booking = await findBookingByToken(token);
  if (!booking) notFound();
  return (
    <section className="container-page max-w-3xl py-12 sm:py-16">
      <p className="eyebrow">Your booking</p>
      <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">Free demo class</h1>
      <ManageBooking
        token={token}
        booking={{
          ref: booking.bookingRef,
          name: booking.fullName,
          status: booking.status,
          startsAt: booking.startsAt.toISOString(),
          timezone: booking.visitorTimezone,
          program: booking.course?.title ?? booking.programInterest ?? "General demo",
          mode: booking.mode,
          meetingLink: booking.status === "CONFIRMED" || booking.status === "RESCHEDULED" ? booking.meetingLink : null,
        }}
      />
    </section>
  );
}
