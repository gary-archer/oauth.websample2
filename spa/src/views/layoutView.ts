import {DomUtils} from './domUtils';

/*
 * Create the parent layout view with spacing from the edge of the browser
 */
export class LayoutView {

    public load(): void {
        DomUtils.createDiv('#root', 'container', 'max-w-screen-2xl mx-auto sm:px-8 md:px-16 lg:px-24 py-2');
    }
}
