import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "../ui/Button";
import { FormInput } from "../ui/Input";
import "./LoginForm.css"

export const LoginForm = () => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="login-page-container">
      <div className="login-wrapper">

        {/* Card do Formulário */}
        <div className="login-card">
          <div className="login-header">
            <h2 className="login-title">Bem-vindo à Wawa</h2>
            <p className="login-subtitle">Aceda à sua conta</p>
          </div>

          <div className="form-group">
            <label className="form-label">Número de Telemóvel</label>
            <div className="phone-input-group">
              <span className="country-code">+244</span>
              <FormInput tipo="text" placeholder="9XX XXX XXX" className="form-input" />
            </div>
          </div>

          <div className="form-group">
            <div className="form-label-row">
              <label className="form-label">Palavra-passe</label>
              <a href="#" className="forgot-link">Esqueceu-se?</a>
            </div>

            <div className="input-wrapper">
              <FormInput
                tipo={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className="form-input"
              />
              <button
                type="button"
                className="toggle-password-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Mostrar/Ocultar palavra-passe"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <Button message="ENTRAR" className="btn-wawa" />

          <div className="login-footer">
            Ainda não tem conta? <a href="#" className="register-link">Registe-se</a>
          </div>
        </div>

      </div>
    </div>
  );
};