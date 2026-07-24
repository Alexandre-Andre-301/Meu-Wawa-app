// src/pages/public/Login/login.tsx
import { LogoTipo } from "../../../components/forms/Logo";
import { LoginForm } from "../../../components/forms/LoginForm";
import "../../../App.css";

export const LoginPage = () => {
  return (
    <div className="login-container">
      {/* LADO ESQUERDO - Exatamente 50% */}
      <div className="left-section">
        <div className="overlay-content">
          <h1>Bem-vindo à Wawa</h1>
          <p>Gerencie as suas operações com facilidade e eficiência.</p>
        </div>
      </div>

      {/* LADO DIREITO - Exatamente 50% */}
      <div className="right-section">
        <div className="form-wrapper">
          <LogoTipo />
          <LoginForm />
        </div>
      </div>
    </div>
  );
};