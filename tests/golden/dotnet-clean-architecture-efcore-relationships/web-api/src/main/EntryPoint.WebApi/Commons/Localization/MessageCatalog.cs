namespace Io.Example.Diamond.EntryPoint.WebApi.Commons.Localization;

public static class MessageCatalog
{
    private static readonly Dictionary<string, Dictionary<string, string>> Catalogs = new(StringComparer.Ordinal)
    {
        ["en"] = new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["common.conflict.value.duplicate"] = "Value is already in use.",
            ["common.error.internal-server-error"] = "Internal server error.",
            ["common.error.invalid-request"] = "Invalid request.",
            ["common.error.invalid-value"] = "Invalid value.",
            ["common.filter.field.unsupported"] = "Unsupported filter field.",
            ["common.identifier.required"] = "Identifier is required.",
            ["common.paging.page.invalid"] = "Page index must be greater than or equal to zero.",
            ["common.paging.size.invalid"] = "Page size must be greater than zero.",
            ["common.paging.size.too-large"] = "Page size must be less than or equal to 100.",
            ["common.patch.field.required"] = "At least one field must be provided.",
            ["common.rest.filter.field.unsupported"] = "Unsupported filter field.",
            ["common.rest.filter.format.invalid"] = "Filter format is invalid.",
            ["common.rest.filter.operator.not-allowed"] = "Filter operator is not allowed for this field.",
            ["common.rest.filter.operator.unsupported"] = "Unsupported filter operator.",
            ["common.rest.filter.value.invalid"] = "Filter value is invalid.",
            ["common.rest.filter.value.not-allowed"] = "Filter value is not allowed for this operator.",
            ["common.rest.filter.value.required"] = "Filter value is required.",
            ["common.rest.sort.direction.unsupported"] = "Unsupported sort direction.",
            ["common.rest.sort.field.unsupported"] = "Unsupported sort field.",
            ["common.rest.sort.format.invalid"] = "Sort format is invalid.",
            ["common.sort.field.unsupported"] = "Unsupported sort field.",
            ["region.name.required"] = "Name is required.",
            ["region.not-found"] = "Region was not found.",
            ["region.already-exists"] = "Region already exists.",
            ["customer.name.required"] = "Name is required.",
            ["customer.regionId.required"] = "regionId is required.",
            ["customer.not-found"] = "Customer was not found.",
            ["customer.already-exists"] = "Customer already exists.",
            ["region.has-customers"] = "Region has active customers.",
            ["customer.region-deleted"] = "Customer cannot be restored because its region is deleted.",
            ["order.total.required"] = "Total is required.",
            ["order.billingCustomerId.required"] = "billingCustomerId is required.",
            ["order.not-found"] = "Order was not found.",
            ["order.already-exists"] = "Order already exists.",
            ["customer.has-orders"] = "Customer has active orders.",
            ["order.billing-customer-deleted"] = "Order cannot be restored because its billing customer is deleted.",
            ["order.shipping-customer-deleted"] = "Order cannot be restored because its shipping customer is deleted.",
            ["region.has-orders"] = "Region has active orders.",
            ["order.region-deleted"] = "Order cannot be restored because its region is deleted.",
        },
        ["pt-BR"] = new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["common.conflict.value.duplicate"] = "O valor já está em uso.",
            ["common.error.internal-server-error"] = "Erro interno do servidor.",
            ["common.error.invalid-request"] = "Requisição inválida.",
            ["common.error.invalid-value"] = "Valor inválido.",
            ["common.filter.field.unsupported"] = "Campo de filtro não suportado.",
            ["common.identifier.required"] = "Identificador é obrigatório.",
            ["common.paging.page.invalid"] = "O índice da página deve ser maior ou igual a zero.",
            ["common.paging.size.invalid"] = "O tamanho da página deve ser maior que zero.",
            ["common.paging.size.too-large"] = "O tamanho da página deve ser menor ou igual a 100.",
            ["common.patch.field.required"] = "Pelo menos um campo deve ser informado.",
            ["common.rest.filter.field.unsupported"] = "Campo de filtro não suportado.",
            ["common.rest.filter.format.invalid"] = "O formato do filtro é inválido.",
            ["common.rest.filter.operator.not-allowed"] = "O operador de filtro não é permitido para este campo.",
            ["common.rest.filter.operator.unsupported"] = "Operador de filtro não suportado.",
            ["common.rest.filter.value.invalid"] = "O valor do filtro é inválido.",
            ["common.rest.filter.value.not-allowed"] = "O valor do filtro não é permitido para este operador.",
            ["common.rest.filter.value.required"] = "O valor do filtro é obrigatório.",
            ["common.rest.sort.direction.unsupported"] = "Direção de ordenação não suportada.",
            ["common.rest.sort.field.unsupported"] = "Campo de ordenação não suportado.",
            ["common.rest.sort.format.invalid"] = "O formato da ordenação é inválido.",
            ["common.sort.field.unsupported"] = "Campo de ordenação não suportado.",
            ["region.name.required"] = "O campo Name é obrigatório.",
            ["region.not-found"] = "Recurso Region não encontrado.",
            ["region.already-exists"] = "Recurso Region já existe.",
            ["customer.name.required"] = "O campo Name é obrigatório.",
            ["customer.regionId.required"] = "O campo regionId é obrigatório.",
            ["customer.not-found"] = "Recurso Customer não encontrado.",
            ["customer.already-exists"] = "Recurso Customer já existe.",
            ["region.has-customers"] = "Region: existem registros ativos de Customer.",
            ["customer.region-deleted"] = "Customer: não é possível restaurar porque o registro de Region foi excluído.",
            ["order.total.required"] = "O campo Total é obrigatório.",
            ["order.billingCustomerId.required"] = "O campo billingCustomerId é obrigatório.",
            ["order.not-found"] = "Recurso Order não encontrado.",
            ["order.already-exists"] = "Recurso Order já existe.",
            ["customer.has-orders"] = "Customer: existem registros ativos de Order.",
            ["order.billing-customer-deleted"] = "Order: não é possível restaurar porque o registro de Customer foi excluído.",
            ["order.shipping-customer-deleted"] = "Order: não é possível restaurar porque o registro de Customer foi excluído.",
            ["region.has-orders"] = "Region: existem registros ativos de Order.",
            ["order.region-deleted"] = "Order: não é possível restaurar porque o registro de Region foi excluído.",
        },
    };

    public static IReadOnlyCollection<string> Locales => Catalogs.Keys;

    public static IReadOnlyCollection<string> Keys(string locale) =>
        Catalogs.TryGetValue(locale, out var catalog) ? catalog.Keys : [];

    public static string Translate(string locale, string key, string defaultMessage) =>
        Catalogs.TryGetValue(locale, out var catalog) && catalog.TryGetValue(key, out var text) ? text : defaultMessage;
}
