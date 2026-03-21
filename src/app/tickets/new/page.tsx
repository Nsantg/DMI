"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Esta página ya no se usa — el formulario de creación
// está integrado en el modal de /tickets
export default function NewTicketPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/tickets");
  }, [router]);
  return null;
}
