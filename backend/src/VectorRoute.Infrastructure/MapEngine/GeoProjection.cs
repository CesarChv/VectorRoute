namespace VectorRoute.Infrastructure.MapEngine;

/// <summary>
/// Proyección equirectangular entre coordenadas geográficas y el lienzo del mapa
/// (espacio "mundo" de 1680x1200), con el mismo encuadre del prototipo.
/// </summary>
public class GeoProjection
{
    public const double Width = 1680;
    public const double Height = 1200;
    public const double CenterLat = 40.4168;
    public const double CenterLng = -3.7038;
    private const double LngSpan = 0.092;

    public double MinLat { get; }
    public double MaxLat { get; }
    public double MinLng { get; }
    public double MaxLng { get; }

    public GeoProjection()
    {
        var groundWidthKm = LngSpan * 111.32 * Math.Cos(CenterLat * Math.PI / 180);
        var pxPerKm = Width / groundWidthKm;
        var groundHeightKm = Height / pxPerKm;
        var latSpan = groundHeightKm / 110.57;
        MinLng = CenterLng - LngSpan / 2;
        MaxLng = CenterLng + LngSpan / 2;
        MinLat = CenterLat - latSpan / 2;
        MaxLat = CenterLat + latSpan / 2;
    }

    public (double X, double Y) Project(double lat, double lng) => (
        (lng - MinLng) / (MaxLng - MinLng) * Width,
        (MaxLat - lat) / (MaxLat - MinLat) * Height);

    public (double Lat, double Lng) Unproject(double x, double y) => (
        MaxLat - y / Height * (MaxLat - MinLat),
        MinLng + x / Width * (MaxLng - MinLng));

    /// <summary>Distancia haversine en kilómetros.</summary>
    public static double HaversineKm(double aLat, double aLng, double bLat, double bLng)
    {
        const double r = 6371;
        var dLat = (bLat - aLat) * Math.PI / 180;
        var dLng = (bLng - aLng) * Math.PI / 180;
        var s1 = Math.Sin(dLat / 2);
        var s2 = Math.Sin(dLng / 2);
        var a = s1 * s1 + Math.Cos(aLat * Math.PI / 180) * Math.Cos(bLat * Math.PI / 180) * s2 * s2;
        return 2 * r * Math.Asin(Math.Min(1, Math.Sqrt(a)));
    }
}
