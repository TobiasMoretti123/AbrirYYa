function TelefonoField({
  codigoArea,
  numeroTelefono,
  onArea,
  onNumero
}) {
  return (
    <div className="telefono-grupo">
      <span
        className="telefono-prefijo"
        aria-label="Prefijo de celular argentino"
      >
        +54 9
      </span>

      <input
        type="tel"
        placeholder="Área: 11"
        aria-label="Código de área"
        value={codigoArea}
        onChange={e =>
          onArea(
            e.target.value.replace(/\D/g, '').slice(0, 4)
          )
        }
        inputMode="numeric"
        autoComplete="off"
        required
      />

      <input
        type="tel"
        placeholder="Número"
        aria-label="Número de teléfono"
        value={numeroTelefono}
        onChange={e =>
          onNumero(
            e.target.value.replace(/\D/g, '').slice(0, 8)
          )
        }
        inputMode="numeric"
        autoComplete="off"
        required
      />
    </div>
  )
}

export default TelefonoField
