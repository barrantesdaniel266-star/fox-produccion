import React, { useEffect } from "react";
import { LEGAL, VERSION_POLITICA } from "./datosLegales.jsx";
import "./web.css";

const FECHA = "22 de diciembre de 2026";

const Contacto = () => (
  <ul>
    <li>Responsable: {LEGAL.razon} (marca {LEGAL.marca}), NIT {LEGAL.nit}</li>
    <li>Dirección: {LEGAL.direccion}</li>
    <li>Teléfono y WhatsApp: {LEGAL.telefono}</li>
    <li>Correo: <a href={`mailto:${LEGAL.correo}`}>{LEGAL.correo}</a></li>
    <li>Sitio web: {LEGAL.sitio}</li>
  </ul>
);

function Privacidad() {
  return (
    <>
      <h1>Política de tratamiento de datos personales</h1>
      <p className="legal-v">Versión {VERSION_POLITICA}. Vigente desde el {FECHA}.</p>

      <h2>1. Quién es el responsable</h2>
      <p>{LEGAL.razon} es la responsable del tratamiento de los datos personales que recolecta en sus sedes, su sitio web, su chat, WhatsApp, teléfono y correo.</p>
      <Contacto />

      <h2>2. Marco legal</h2>
      <p>Esta política se rige por el artículo 15 de la Constitución Política, la Ley 1581 de 2012, el Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015), la Ley 1266 de 2008 en lo que aplique, la Ley 1480 de 2011 (Estatuto del Consumidor), la Ley 2300 de 2023 sobre contacto con consumidores y las instrucciones de la Superintendencia de Industria y Comercio (SIC).</p>

      <h2>3. Qué datos recolectamos</h2>
      <ul>
        <li><b>Identificación y contacto:</b> nombre o razón social, tipo y número de documento o NIT, celular, correo, dirección y ciudad.</li>
        <li><b>Comerciales:</b> productos que cotiza o compra, medidas del cerramiento, valores, abonos, forma de pago, entregas y garantías.</li>
        <li><b>Conversaciones:</b> mensajes que nos escribe por el chat de la web, WhatsApp, correo o teléfono.</li>
        <li><b>Cuenta en la web:</b> correo, contraseña (la guarda un servicio de autenticación y nosotros no la vemos), fecha del último ingreso, número de ingresos y tipo de dispositivo (celular o computador).</li>
      </ul>
      <p>No pedimos datos sensibles (salud, origen, orientación, afiliaciones, biometría). No guardamos números de tarjeta: el sistema solo registra el medio de pago usado. Nuestros canales no están dirigidos a menores de 18 años; si nos escribe un menor, solo trataremos sus datos con autorización de su representante legal.</p>

      <h2>4. Para qué los usamos</h2>
      <ul>
        <li>Responder su cotización, chat o consulta y asesorarlo en su compra.</li>
        <li>Facturar, expedir remisiones y cotizaciones, registrar pagos y abonos, y cumplir obligaciones contables y tributarias.</li>
        <li>Fabricar a la medida, alistar y despachar pedidos y coordinar su entrega.</li>
        <li>Atender garantías, devoluciones, peticiones, quejas y reclamos.</li>
        <li>Mantener su cuenta en la web y mostrarle sus cotizaciones y compras.</li>
        <li>Prevenir fraude, proteger la seguridad de nuestros sistemas y atender requerimientos de autoridades.</li>
        <li>Mejorar nuestro servicio con estadísticas internas.</li>
        <li><b>Ofertas y novedades:</b> solo si usted lo autoriza de forma separada y opcional. Puede retirar ese permiso en cualquier momento y no afecta el resto del servicio.</li>
      </ul>

      <h2>5. Su autorización</h2>
      <p>Tratamos sus datos con su autorización previa, expresa e informada. La obtenemos con una casilla sin marcar de antemano en la web, o de forma verbal o escrita en la tienda, y la dejamos registrada con fecha y versión de esta política. Guardamos prueba de la autorización mientras tratemos sus datos. No necesitamos autorización cuando la ley lo permite, por ejemplo para cumplir obligaciones legales o una orden de autoridad.</p>

      <h2>6. Sus derechos</h2>
      <p>Como titular de los datos usted puede:</p>
      <ul>
        <li>Conocer, actualizar y rectificar sus datos.</li>
        <li>Pedir prueba de la autorización que nos dio.</li>
        <li>Ser informado del uso que damos a sus datos.</li>
        <li>Presentar quejas ante la SIC por infracciones a la ley.</li>
        <li>Revocar la autorización y pedir la supresión de sus datos cuando no se respeten los principios y garantías legales, o cuando no exista un deber legal o contractual de conservarlos.</li>
        <li>Acceder gratuitamente a sus datos personales.</li>
      </ul>

      <h2>7. Cómo ejercer sus derechos</h2>
      <p>Escríbanos a <a href={`mailto:${LEGAL.correo}`}>{LEGAL.correo}</a>, llame o escriba por WhatsApp al {LEGAL.telefono}, o vaya a {LEGAL.direccion}. Indique su nombre, documento, qué quiere hacer y cómo contactarlo. Para proteger sus datos podemos pedirle que acredite su identidad.</p>
      <ul>
        <li><b>Consultas:</b> las respondemos en máximo 10 días hábiles. Si necesitamos más tiempo, se lo informamos antes de que venza el plazo y no pasará de 5 días hábiles adicionales.</li>
        <li><b>Reclamos</b> (corrección, actualización, supresión o revocatoria): los resolvemos en máximo 15 días hábiles. Si la solicitud está incompleta, le pedimos lo que falte dentro de los 5 días siguientes. Si necesitamos más tiempo, se lo informamos, sin pasar de 8 días hábiles adicionales.</li>
        <li>Solo puede acudir a la SIC cuando haya agotado este trámite con nosotros.</li>
      </ul>

      <h2>8. Con quién compartimos sus datos</h2>
      <p>No vendemos sus datos. Los compartimos solo en lo necesario con:</p>
      <ul>
        <li>Proveedores tecnológicos que alojan y operan nuestros sistemas: Google (Firebase, Cloud Firestore, Firebase Authentication, Google Maps y Gmail), Microsoft (cuentas de acceso del personal y servicios de oficina), Vercel Inc. y Meta (WhatsApp) cuando nos escribe por ese medio.</li>
        <li>Transportadoras y mensajeros, para entregarle su pedido.</li>
        <li>Contadores, asesores y entidades financieras, para facturación, pagos y obligaciones legales.</li>
        <li>Autoridades judiciales, tributarias o administrativas cuando lo exijan.</li>
      </ul>
      <p>Algunos de estos proveedores tienen servidores fuera de Colombia, por ejemplo en Estados Unidos. Al autorizar esta política usted autoriza esa transmisión y transferencia internacional, y nosotros exigimos a esos proveedores medidas de seguridad y confidencialidad.</p>

      <h2>9. Cómo cuidamos sus datos</h2>
      <p>Aplicamos medidas técnicas, humanas y administrativas razonables: conexión cifrada (HTTPS), acceso al sistema solo con la cuenta corporativa de cada empleado, permisos por rol y reglas de seguridad en la base de datos. Nuestro personal está obligado a mantener la confidencialidad de la información de los clientes. Ningún sistema es infalible; si ocurre un incidente que afecte sus datos, lo manejaremos conforme a la ley y lo reportaremos a la SIC cuando corresponda.</p>

      <h2>10. Almacenamiento en su navegador</h2>
      <p>Este sitio usa solo almacenamiento del navegador necesario para funcionar: su lista de cotización, su sesión de cuenta y la sesión del chat. No usamos cookies de publicidad ni herramientas de analítica de terceros. Las tipografías las sirve Google Fonts y los mapas de las sedes Google Maps; al cargarlos, Google recibe la dirección IP de su dispositivo. Puede borrar estos datos desde la configuración de su navegador.</p>

      <h2>11. Cuánto tiempo los conservamos</h2>
      <p>Conservamos los datos mientras exista la relación comercial y mientras sean necesarios para las finalidades de esta política. Los documentos de ventas, facturas y soportes contables se guardan por el tiempo que exigen las normas comerciales y tributarias. Las conversaciones y cotizaciones se conservan mientras exista interés comercial o hasta que usted pida su supresión, salvo que la ley nos obligue a conservarlas.</p>

      <h2>12. Cambios a esta política</h2>
      <p>Si cambiamos esta política de forma sustancial, lo avisaremos en este sitio y, cuando la ley lo exija, pediremos una nueva autorización. La versión vigente siempre está en {LEGAL.sitio}/privacidad.</p>
    </>
  );
}

function Terminos() {
  return (
    <>
      <h1>Términos y condiciones</h1>
      <p className="legal-v">Versión {VERSION_POLITICA}. Vigente desde el {FECHA}.</p>

      <h2>1. Quién vende</h2>
      <p>Este sitio es operado por {LEGAL.razon}, NIT {LEGAL.nit}, con domicilio en {LEGAL.direccion}. Teléfono y WhatsApp {LEGAL.telefono}. Correo <a href={`mailto:${LEGAL.correo}`}>{LEGAL.correo}</a>.</p>

      <h2>2. Uso del sitio</h2>
      <p>Al usar este sitio acepta estos términos. Debe dar información veraz y no usar el sitio para fines ilícitos ni para afectar su funcionamiento. Los textos, las fotos, el diseño y el logo de {LEGAL.marca} son de la empresa.</p>

      <h2>3. Productos, precios y disponibilidad</h2>
      <p>Los precios están en pesos colombianos (COP) y son precios de lista con IVA incluido, salvo que se indique otra cosa. Las fotos, descripciones, dibujos y el cálculo de materiales del armador de cercas son referenciales y no reemplazan la medición en obra. La disponibilidad "Disponible", "Pocas unidades" o "Bajo pedido" es informativa y puede cambiar; la confirmamos al cotizar. Podemos corregir un precio publicado por error evidente antes de confirmar su pedido.</p>

      <h2>4. Cotizaciones y compra</h2>
      <p>Este sitio no procesa pagos. Al enviar su solicitud, un asesor le responde con el precio final, la disponibilidad, el costo del transporte y la forma de pago. La cotización no obliga a ninguna de las partes hasta que usted la acepte y nosotros confirmemos su pedido. Las cotizaciones son válidas por 15 días, salvo que el documento indique otra cosa.</p>

      <h2>5. Entrega y retiro</h2>
      <p>El transporte, su costo y el tiempo estimado se acuerdan antes de confirmar el pedido. Revise las cantidades y medidas al recibir. Transcurridos treinta (30) días calendario desde la fecha de compra, no nos hacemos responsables por la conservación, custodia o devolución de la mercancía que no haya retirado.</p>

      <h2>6. Derecho de retracto en compras a distancia</h2>
      <p>Si compra por la web, el chat, WhatsApp o teléfono, puede retractarse dentro de los 5 días hábiles siguientes a la entrega del producto, según el artículo 47 de la Ley 1480 de 2011. Para ello el producto debe estar sin uso, completo y en su empaque original. Escríbanos al correo o al WhatsApp indicando su pedido. Los costos de transporte de la devolución corren por cuenta del consumidor y le devolvemos el dinero dentro de los 30 días calendario siguientes al ejercicio del retracto. El retracto no aplica a bienes hechos a la medida o personalizados (por ejemplo, malla cortada o tejida a una medida especial), ni a los que por su naturaleza no puedan devolverse o puedan deteriorarse con rapidez. No aplica a las compras hechas de forma presencial en nuestras sedes.</p>

      <h2 id="garantia">7. Políticas de garantía</h2>
      <p>En cumplimiento de la Ley 1480 de 2011 (Estatuto del Consumidor) y el Código de Comercio colombiano, Mallas & Alambres Fox establece las siguientes políticas de garantía aplicables a todos los productos comercializados.</p>
      <p><b>Cobertura.</b> La garantía cubre defectos de fabricación, fallas en la galvanización, deterioro prematuro del alambre o defectos en el trenzado de la malla.</p>
      <p><b>Exclusiones.</b> La garantía no cubre:</p>
      <ul>
        <li>Daños ocasionados por mal uso o instalación incorrecta.</li>
        <li>Deterioro por manipulación indebida, cortes, golpes, exposición a químicos o condiciones distintas a las recomendadas.</li>
        <li>Material que no haya sido recogido dentro de los treinta (30) días calendario siguientes a la compra.</li>
        <li>Alteraciones o reparaciones realizadas por terceros no autorizados.</li>
      </ul>
      <p><b>Cómo reclamar.</b></p>
      <ul>
        <li>Presentar la factura de compra original.</li>
        <li>Notificar la reclamación al correo mallasyalambresfox@gmail.com o al teléfono 310 754 1094 dentro del término de la garantía.</li>
        <li>Entregar el producto para su revisión técnica.</li>
        <li>La empresa tendrá un plazo máximo de quince (15) días hábiles para responder a la solicitud, según lo dispuesto en la Ley 1480 de 2011.</li>
      </ul>
      <p><b>Opciones de solución.</b> Según el resultado de la revisión, la empresa podrá reparar el producto, reponerlo por otro de iguales características o devolver el dinero pagado, conforme al Estatuto del Consumidor.</p>

      <h2>8. Datos personales</h2>
      <p>Tratamos sus datos según la <a href="/privacidad">Política de tratamiento de datos personales</a>.</p>

      <h2>9. Responsabilidad</h2>
      <p>Hacemos lo posible por mantener el sitio disponible y la información correcta, pero puede haber interrupciones o errores. En los límites que permite la ley, no respondemos por daños derivados del uso del sitio ni por enlaces de terceros. Nada en estos términos excluye ni reduce los derechos irrenunciables del consumidor.</p>

      <h2>10. Peticiones, quejas y reclamos</h2>
      <p>Puede presentar peticiones, quejas y reclamos por los canales de la sección 1. Si no está conforme con nuestra respuesta, puede acudir a la Superintendencia de Industria y Comercio (SIC), autoridad de protección al consumidor y de protección de datos personales: <a href="https://www.sic.gov.co" target="_blank" rel="noreferrer">www.sic.gov.co</a>.</p>

      <h2>11. Ley aplicable</h2>
      <p>Estos términos se rigen por las leyes de la República de Colombia. Cualquier controversia se resolverá ante los jueces competentes de Bogotá, sin perjuicio del derecho del consumidor de acudir a la SIC.</p>

      <h2>12. Cambios</h2>
      <p>Podemos actualizar estos términos. La versión vigente es la publicada en este sitio. Los cambios no afectan los pedidos ya confirmados.</p>
    </>
  );
}

export default function Legal({ cual }) {
  useEffect(() => {
    document.title = (cual === "terminos" ? "Términos y condiciones" : "Política de datos personales") + " | Mallas y Alambres Fox";
    window.scrollTo(0, 0);
  }, [cual]);
  return (
    <div className="fx">
      <header className="legal-top wrap">
        <a href="/"><img src="/web/logo.png" alt="Mallas y Alambres Fox, ir al inicio" width="150" height="46" /></a>
        <nav className="nav" aria-label="Documentos legales">
          <a href="/privacidad" aria-current={cual !== "terminos" ? "page" : undefined}>Datos personales</a>
          <a href="/terminos" aria-current={cual === "terminos" ? "page" : undefined}>Términos y condiciones</a>
          <a href="/">Volver al inicio</a>
        </nav>
      </header>
      <main className="legal wrap">
        {cual === "terminos" ? <Terminos /> : <Privacidad />}
      </main>
      <footer className="legal-pie">
        <div className="wrap">
          <img src="/web/logo.png" alt="Mallas y Alambres Fox" width="150" height="46" />
          <p>{LEGAL.razon} · NIT {LEGAL.nit} · {LEGAL.direccion}</p>
          <p><a href="/privacidad">Política de datos personales</a> · <a href="/terminos">Términos y condiciones</a></p>
        </div>
      </footer>
    </div>
  );
}
