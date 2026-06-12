using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace VectorRoute.Api.Controllers;

public record ClientConfigDto(string MapMode, double CenterLat, double CenterLng, double InitialZoom);

public class ConfigController(IConfiguration configuration) : ApiControllerBase
{
    /// <summary>Configuración que el cliente necesita para elegir el modo de mapa.</summary>
    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType<ClientConfigDto>(StatusCodes.Status200OK)]
    public ActionResult<ClientConfigDto> Get() =>
        Ok(new ClientConfigDto(
            MapMode: configuration.GetValue<string>("Map:Mode") ?? "procedural",
            CenterLat: configuration.GetValue<double?>("Map:Center:Lat") ?? 40.4168,
            CenterLng: configuration.GetValue<double?>("Map:Center:Lng") ?? -3.7038,
            InitialZoom: configuration.GetValue<double?>("Map:InitialZoom") ?? 12));
}
