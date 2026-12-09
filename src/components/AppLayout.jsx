import React from "react";
import { Outlet } from "react-router-dom";
import NavegacaoRapida from "@/components/NavegacaoRapida";

export default function AppLayout() {
  return (
    <>
      <Outlet />
      <NavegacaoRapida />
    </>
  );
}