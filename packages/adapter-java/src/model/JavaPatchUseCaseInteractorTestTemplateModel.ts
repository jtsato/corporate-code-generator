export interface JavaPatchUseCaseInteractorTestRelationshipScenario {
  readonly testMethodSuffix: string;
  readonly accessorName: string;
  readonly presenceAccessorName: string;
  readonly suppliedIdentifierExpression: string;
  readonly absentCommandArguments?: readonly string[];
  readonly nullCommandArguments: readonly string[];
  readonly suppliedCommandArguments: readonly string[];
}

export interface JavaPatchUseCaseInteractorTestTemplateModel {
  readonly packageName: string;
  readonly imports: readonly string[];
  readonly className: string;
  readonly interactorType: string;
  readonly fakeGatewayType: string;
  readonly gatewayType: string;
  readonly entityType: string;
  readonly commandType: string;
  readonly identifierType: string;
  readonly currentEntityArguments: readonly string[];
  readonly commandArguments: readonly string[];
  readonly updatedCommandArguments: readonly string[];
  readonly fieldAssertions: readonly { readonly accessorName: string; readonly expectedExpression: string }[];
  readonly updatedFieldAssertions: readonly { readonly accessorName: string; readonly expectedExpression: string }[];
  readonly requiredFields: readonly { readonly fieldName: string; readonly messageKey: string; readonly testMethodSuffix: string; readonly nullArguments: readonly string[] }[];
  readonly emptyCommandArguments: readonly string[];
  readonly executeMethodName: string;
  readonly gatewayFindByIdMethodName: string;
  readonly gatewayUpdateMethodName: string;
  readonly relationshipAtomicMethod?: string;
  readonly relationshipFakeMethods?: readonly {
    readonly commandType: string;
    readonly methodName: string;
    readonly callCount?: "create" | "update" | "patch";
    readonly recordsCommand?: boolean;
  }[];
  readonly relationshipDelegationCommandType?: string;
  readonly updatedCommandAssertions?: readonly { readonly accessorName: string; readonly expectedExpression: string }[];
  readonly omittedValueAccessorName?: string;
  readonly omittedPresenceAccessorName?: string;
  readonly commandRequiredMessageKey: string;
  readonly atLeastOneFieldMessageKey: string;
  readonly hasOptionalNullScenario: boolean;
  readonly optionalNullFieldName: string;
  readonly optionalNullCommandArguments: readonly string[];
  readonly hasOmittedFieldScenario: boolean;
  readonly omittedFieldName: string;
  readonly omittedExpectedExpression: string;
  readonly omittedCommandArguments: readonly string[];
  readonly optionalRelationshipScenarios?: readonly JavaPatchUseCaseInteractorTestRelationshipScenario[];
  readonly secondaryDependencyFixtureExpression?: string;
}
